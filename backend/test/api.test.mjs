import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';
import { unstable_readConfig, unstable_splitSqlQuery } from 'wrangler';

const config = unstable_readConfig({
  config: fileURLToPath(new URL('../wrangler.local.jsonc', import.meta.url)),
});
const user = { id: 'legacy-user', email: 'legacy@example.com', password: 'test-password' };
const scanner = { id: 'qr-scanner', email: 'scanner@example.com', password: 'scanner-password' };
const baseUrl = config.vars.BETTER_AUTH_URL;
const sender = 'Flocka <auth@example.com>';
const worker = new Miniflare(convertV4MiniflareOptions({
  cf: false,
  modules: true,
  scriptPath: fileURLToPath(new URL('../dist/index.js', import.meta.url)),
  compatibilityDate: config.compatibility_date,
  compatibilityFlags: config.compatibility_flags,
  bindings: {
    ...config.vars,
    ENVIRONMENT: 'production',
    BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
    RESEND_API_KEY: 'test-key',
    RESEND_FROM_EMAIL: sender,
  },
  d1Databases: ['DB'],
  r2Buckets: ['R2'],
  outboundService: async (request) => {
    assert.equal(request.url, 'https://api.resend.com/emails');
    assert.equal(request.method, 'POST');
    assert.equal(request.headers.get('Authorization'), 'Bearer test-key');
    const mail = await request.json();
    assert.equal(mail.from, sender);
    pendingMail.get(mail.to[0])?.(mail);
    return Response.json({ id: 'test-email-id' });
  },
}));

const pendingMail = new Map();

function captureMail(email) {
  return new Promise((resolve) => pendingMail.set(email, resolve))
    .finally(() => pendingMail.delete(email));
}

function request(path, options) {
  return worker.dispatchFetch(new URL(path, baseUrl), { redirect: 'manual', ...options });
}

function post(path, body, headers = {}) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl, ...headers },
    body: JSON.stringify(body),
  });
}

function authorization(token) {
  return { Authorization: `Bearer ${token}` };
}

async function login(email, password, prefix = '/auth') {
  const response = await post(`${prefix}/login`, { email, password });
  const body = await response.json();
  assert.equal(response.status, 200, JSON.stringify(body));
  return body.data;
}

async function applyMigration(db, name) {
  const sql = await readFile(new URL(`../db/migrations/${name}`, import.meta.url), 'utf8');
  await db.batch(unstable_splitSqlQuery(sql).map((query) => db.prepare(query)));
}

before(async () => {
  const db = await worker.getD1Database('DB');
  await applyMigration(db, '0001_legacy_schema.sql');
  await db.prepare('INSERT INTO users (id, email, hashed_password, email_verified) VALUES (?, ?, ?, 1)')
    .bind(user.id, user.email.toUpperCase(), bcrypt.hashSync(user.password, 4)).run();
  await db.prepare('INSERT INTO cards (id, user_id, card_name, image_key) VALUES (?, ?, ?, ?)')
    .bind('legacy-card', user.id, 'Legacy card', 'cards/legacy-user/image.png').run();
  await db.prepare('INSERT INTO exchanges (id, owner_user_id, collected_card_id) VALUES (?, ?, ?)')
    .bind('legacy-exchange', user.id, 'legacy-card').run();
  await applyMigration(db, '0002_better_auth.sql');
  await applyMigration(db, '0003_exchange_my_card.sql');
  await applyMigration(db, '0004_idempotency_receipts.sql');
  await db.prepare("INSERT INTO users (id, email, name, email_verified, updated_at) VALUES (?, ?, '', 1, CURRENT_TIMESTAMP)")
    .bind(scanner.id, scanner.email).run();
  await db.prepare(`
    INSERT INTO auth_accounts (id, accountId, providerId, userId, password, createdAt, updatedAt)
    VALUES (?, ?, 'credential', ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `).bind(scanner.id, scanner.id, scanner.id, bcrypt.hashSync(scanner.password, 4)).run();
  const r2 = await worker.getR2Bucket('R2');
  await r2.put('cards/legacy-user/image.png', 'legacy image data', { httpMetadata: { contentType: 'image/png' } });
});

after(() => worker.dispose());

beforeEach(async () => {
  const db = await worker.getD1Database('DB');
  await db.prepare('DELETE FROM auth_rate_limits').run();
});

test('health, not found, and CORS preflight keep the existing response', async () => {
  const health = await request('/');
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('access-control-allow-origin'), '*');
  assert.equal((await health.json()).success, true);

  const missing = await request('/not-a-route');
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get('access-control-allow-origin'), '*');

  const preflight = await request('/users/me', { method: 'OPTIONS' });
  assert.equal(preflight.status, 200);
  assert.equal(preflight.headers.get('access-control-allow-origin'), '*');
  assert.match(preflight.headers.get('access-control-allow-headers'), /Idempotency-Key/i);
  assert.deepEqual(await preflight.json(), {});
});

test('migration retains the legacy password, user ID, card and R2 image', async () => {
  const session = await login(user.email, user.password, '/users');
  assert.equal(session.user.id, user.id);
  const headers = authorization(session.token);
  for (const route of ['/auth/me', '/users/me']) {
    const profile = await request(route, { headers });
    assert.equal(profile.status, 200);
    const { data } = await profile.json();
    assert.equal(data.id, user.id);
    assert.equal(data.email_verified, true);
    assert.equal('hashed_password' in data, false);
  }
  const cards = await request('/cards', { headers });
  assert.equal(cards.status, 200);
  assert.equal((await cards.json()).data[0].id, 'legacy-card');
  const image = await request('/cards/image/cards/legacy-user/image.png');
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.equal(await image.text(), 'legacy image data');
  const exchange = await request('/exchanges/legacy-exchange', { headers });
  assert.equal(exchange.status, 200);
  const { data } = await exchange.json();
  assert.equal(data.my_card_id, null);
  assert.equal(data.my_card_name, null);
  assert.equal(data.my_card_image_url, null);
  assert.equal(new URL(data.card.image_url).pathname, '/cards/image/cards/legacy-user/image.png');
  const logs = await request('/exchanges/qr-logs', { headers });
  assert.equal(logs.status, 200);
  assert.deepEqual((await logs.json()).data, { logs: [], total: 0, newLogs: 0 });
  assert.equal((await request('/exchanges/unknown-id', { headers })).status, 404);
});

test('card image uploads use the same R2 binding as downloads', async () => {
  const { token } = await login(user.email, user.password);
  const form = new FormData();
  form.set('file', new File(['uploaded bytes'], 'card.PNG', { type: 'image/png' }));
  const multipart = new Response(form);
  const upload = await request('/cards/upload', {
    method: 'POST',
    body: await multipart.arrayBuffer(),
    headers: { ...authorization(token), 'Content-Type': multipart.headers.get('content-type') },
  });
  assert.equal(upload.status, 201);
  const { data } = await upload.json();
  assert.match(data.fileKey, /^cards\/legacy-user\/.+\.png$/);

  const image = await request(`/cards/image/${data.fileKey}`);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.equal(await image.text(), 'uploaded bytes');
});

test('QR exchanges record each owner’s own card and clear the reference when it is deleted', async () => {
  const db = await worker.getD1Database('DB');
  await db.prepare('INSERT INTO cards (id, user_id, card_name) VALUES (?, ?, ?)')
    .bind('scanner-card', scanner.id, 'Photography').run();

  const ownerHeaders = authorization((await login(user.email, user.password)).token);
  const scannerHeaders = authorization((await login(scanner.email, scanner.password)).token);
  const invalid = await post('/exchanges', { collected_card_id: 'legacy-card', my_card_id: 'legacy-card' }, scannerHeaders);
  assert.equal(invalid.status, 400);

  const qr = await post('/exchanges/qr/generate', { cardId: 'legacy-card' }, ownerHeaders);
  const qrBody = await qr.json();
  assert.equal(qr.status, 200, JSON.stringify(qrBody));
  const nextQr = await post('/exchanges/qr/generate', { cardId: 'legacy-card' }, ownerHeaders);
  assert.equal(nextQr.status, 200);
  const nextQrData = (await nextQr.json()).data.qrData;
  assert.notEqual(nextQrData, qrBody.data.qrData);

  const scan = { qrData: qrBody.data.qrData, myCardId: 'scanner-card' };
  const legacyReplies = await Promise.all([
    post('/exchanges/qr', scan, scannerHeaders),
    post('/exchanges/qr', { ...scan, qrData: JSON.parse(scan.qrData).token }, scannerHeaders),
  ]);
  const legacyResult = await legacyReplies[0].json();
  assert.equal(legacyReplies[0].status, 200, JSON.stringify(legacyResult));
  assert.equal(legacyReplies[1].status, 200);
  assert.deepEqual(await legacyReplies[1].json(), legacyResult);

  const keyedScan = { ...scan, qrData: nextQrData };
  const requestId = 'qr-operation';
  const keyedReplies = await Promise.all([
    post('/exchanges/qr', keyedScan, { ...scannerHeaders, 'Idempotency-Key': requestId }),
    post('/exchanges/qr', { ...keyedScan, request_id: requestId }, scannerHeaders),
  ]);
  const keyedResult = await keyedReplies[0].json();
  assert.equal(keyedReplies[0].status, 200, JSON.stringify(keyedResult));
  assert.equal(keyedReplies[1].status, 200);
  assert.deepEqual(await keyedReplies[1].json(), keyedResult);
  assert.notEqual(keyedResult.data.exchangeLogId, legacyResult.data.exchangeLogId);

  const sameKeyWithOlderQr = await post('/exchanges/qr', { ...scan, request_id: requestId }, scannerHeaders);
  assert.equal(sameKeyWithOlderQr.status, 200);
  assert.deepEqual(await sameKeyWithOlderQr.json(), keyedResult);

  await db.prepare('DELETE FROM qr_exchange_tokens WHERE card_id = ?').bind('legacy-card').run();
  const retryAfterCleanup = await post('/exchanges/qr', keyedScan, scannerHeaders);
  assert.equal(retryAfterCleanup.status, 200);
  assert.deepEqual(await retryAfterCleanup.json(), keyedResult);
  assert.equal(await db.prepare('SELECT count(*) AS total FROM qr_exchange_logs WHERE scanner_user_id = ?')
    .bind(scanner.id).first('total'), 2);
  assert.equal(await db.prepare("SELECT count(*) AS total FROM exchanges WHERE my_card_id = 'scanner-card' OR collected_card_id = 'scanner-card'")
    .first('total'), 2);

  for (const [headers, collectedId, ownId, ownName] of [
    [scannerHeaders, 'legacy-card', 'scanner-card', 'Photography'],
    [ownerHeaders, 'scanner-card', 'legacy-card', 'Legacy card'],
  ]) {
    const list = await request('/exchanges', { headers });
    assert.equal(list.status, 200);
    const { data } = await list.json();
    const item = data.collections.find(exchange => exchange.card.id === collectedId);
    assert.equal(item.my_card_id, ownId);
    assert.equal(item.my_card_name, ownName);
    const detail = await request(`/exchanges/${item.id}`, { headers });
    assert.equal(detail.status, 200);
    assert.equal((await detail.json()).data.my_card_id, ownId);
    if (ownId === 'legacy-card') {
      assert.equal(new URL(item.my_card_image_url).pathname, '/cards/image/cards/legacy-user/image.png');
    }
  }

  await db.prepare('DELETE FROM cards WHERE id = ?').bind('scanner-card').run();
  const list = await request('/exchanges', { headers: scannerHeaders });
  const { data } = await list.json();
  assert.equal(data.collections[0].card.id, 'legacy-card');
  assert.equal(data.collections[0].my_card_id, null);
});

test('card creation replays the first result for the same user and key', async () => {
  const headers = {
    ...authorization((await login(scanner.email, scanner.password)).token),
    'Idempotency-Key': 'card-operation',
  };
  const card = { card_name: 'Idempotent card', image_key: 'cards/first.png' };
  const replies = await Promise.all([post('/cards', card, headers), post('/cards', card, headers)]);
  assert.equal(replies[0].status, 201);
  assert.equal(replies[1].status, 201);
  const result = await replies[0].json();
  assert.deepEqual(await replies[1].json(), result);
  const retry = await post('/cards', { ...card, image_key: 'cards/reuploaded.png' }, headers);
  assert.equal(retry.status, 201);
  assert.deepEqual(await retry.json(), result);

  const db = await worker.getD1Database('DB');
  assert.equal(await db.prepare('SELECT count(*) AS total FROM cards WHERE user_id = ? AND card_name = ?')
    .bind(scanner.id, card.card_name).first('total'), 1);
  const otherUser = await post('/cards', card, {
    ...authorization((await login(user.email, user.password)).token),
    'Idempotency-Key': headers['Idempotency-Key'],
  });
  assert.equal(otherUser.status, 201);
  assert.notEqual((await otherUser.json()).data.id, result.data.id);
});

test('direct collection saves the caller’s own card when provided', async () => {
  const db = await worker.getD1Database('DB');
  const headers = authorization((await login(scanner.email, scanner.password)).token);
  await db.batch([
    db.prepare('INSERT INTO cards (id, user_id, card_name) VALUES (?, ?, ?)').bind('direct-own', scanner.id, 'Design'),
    db.prepare('INSERT INTO cards (id, user_id, card_name) VALUES (?, ?, ?)').bind('direct-target', user.id, 'Target'),
    db.prepare('INSERT INTO cards (id, user_id, card_name) VALUES (?, ?, ?)').bind('direct-unknown', user.id, 'Shared'),
  ]);
  for (const [collectedId, myCardId] of [['direct-target', 'direct-own'], ['direct-unknown', undefined]]) {
    const response = await post('/exchanges', { collected_card_id: collectedId, my_card_id: myCardId }, headers);
    const body = await response.json();
    assert.equal(response.status, 200, JSON.stringify(body));
    const detail = await request(`/exchanges/${body.data.exchangeId}`, { headers });
    assert.equal(detail.status, 200);
    assert.equal((await detail.json()).data.my_card_id, myCardId ?? null);
  }
});

test('share and exchange links use the configured public origin', async () => {
  const { token } = await login(user.email, user.password);
  const headers = authorization(token);
  const share = await post('/cards/legacy-card/share', {}, headers);
  assert.equal(share.status, 200);
  const { data: shareData } = await share.json();
  const shareUrl = new URL(shareData.shareUrl);
  assert.equal(shareUrl.origin, baseUrl);
  assert.equal(shareUrl.pathname, '/cards/public/legacy-card');
  assert.equal((await request(shareUrl)).status, 200);

  const exchange = await post('/cards/legacy-card/generate-exchange-url', {}, headers);
  assert.equal(exchange.status, 200);
  const { data: exchangeData } = await exchange.json();
  const exchangeUrl = new URL(exchangeData.exchangeUrl);
  assert.equal(exchangeUrl.origin, baseUrl);
  assert.ok(exchangeUrl.searchParams.get('token'));
  const page = await request(exchangeUrl);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('referrer-policy'), 'no-referrer');
  assert.match(await page.text(), /href="flockaapp:\/\/exchange\?token=/);
});

test('only valid sessions are accepted and logout invalidates the session', async () => {
  const missing = await request('/auth/me');
  assert.equal(missing.status, 401);
  assert.equal((await request('/auth/me', { headers: authorization('invalid') })).status, 401);
  assert.equal((await post('/auth/login', { email: user.email, password: user.password }, {
    Origin: 'https://untrusted.example',
  })).status, 403);

  const { token } = await login(user.email, user.password);
  const headers = authorization(token);
  assert.equal((await post('/auth/logout', {}, headers)).status, 200);
  assert.equal((await request('/auth/me', { headers })).status, 401);
});

test('production rate limits persist across auth requests in D1', async () => {
  const headers = { 'CF-Connecting-IP': '192.0.2.10' };
  let response;
  for (let i = 0; i < 15; i++) {
    response = await post('/auth/login', { email: user.email, password: 'incorrect' }, headers);
    if (response.status === 429) break;
    assert.equal(response.status, 401);
  }
  assert.equal(response?.status, 429);
  assert.ok(Number(response.headers.get('retry-after')) > 0);
});

test('sign-up, verification email, password reset and account deletion', { timeout: 15000 }, async () => {
  const email = 'new@example.com';
  const password = 'new-account-password';
  const verificationMail = captureMail(email);
  const registration = await post('/auth/register', { email, name: null, password });
  assert.equal(registration.status, 201, await registration.text());
  const confirmationUrl = (await verificationMail).text.split('\n').at(-1);
  assert.equal(new URL(confirmationUrl).origin, baseUrl);
  const verified = await request(confirmationUrl);
  assert.equal(verified.status, 302);
  assert.equal(new URL(verified.headers.get('location'), baseUrl).pathname, '/auth/verified');
  assert.equal(new URL(verified.headers.get('location'), baseUrl).search, '');

  const session = await login(email, password);
  assert.equal(session.user.email_verified, true);
  const resetMail = captureMail(email);
  const resetRequest = await post('/auth/forgot-password', { email });
  assert.equal(resetRequest.status, 200);
  const resetUrl = (await resetMail).text.split('\n').at(-1);
  assert.equal(new URL(resetUrl).origin, baseUrl);
  const redirect = await request(resetUrl);
  assert.equal(redirect.status, 302);
  const resetPage = new URL(redirect.headers.get('location'), baseUrl);
  const token = resetPage.searchParams.get('token');
  assert.ok(token);
  const form = await request(resetPage);
  assert.equal(form.status, 200);
  assert.match(await form.text(), /autocomplete="new-password"/);

  const newPassword = 'reset-account-password';
  const reset = await request('/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: baseUrl },
    body: new URLSearchParams({ token, newPassword }),
  });
  assert.equal(reset.status, 200, await reset.text());
  assert.equal((await post('/auth/reset-password', { token, newPassword })).status, 400);
  assert.equal((await request('/auth/me', { headers: authorization(session.token) })).status, 401);
  assert.equal((await post('/auth/login', { email, password })).status, 401);

  const signedInAgain = await login(email, newPassword);
  const headers = authorization(signedInAgain.token);
  assert.equal((await request('/users/me', { method: 'DELETE', headers })).status, 200);
  assert.equal((await request('/auth/me', { headers })).status, 401);
  const db = await worker.getD1Database('DB');
  assert.equal(await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first(), null);
});
