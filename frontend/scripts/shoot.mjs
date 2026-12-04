#!/usr/bin/env node
// Expo の Web 版を 390x844 @3x で撮る。
//
//   node scripts/shoot.mjs <port> <path...> [--account a|b|none] [--out <dir>] [--api <url>] [--wait <ms>]
//
// 例:
//   node scripts/shoot.mjs 8101 /home /correction "/card-detail?id={exchange}"
//   node scripts/shoot.mjs 8101 "/home|click:読み取る|wait:600"
//   node scripts/shoot.mjs 8101 /sign-in /sign-up --account none
//
// - 先に `npx expo start --web --port <port>` を動かしておく（README-design.md）。
// - ログインは見本データのアカウントで自動で行う（API でトークンを取り、localStorage に入れてから開く）。
// - パスの中の {exchange} {exchange2} は、そのアカウントのアルバムの 1・2 枚目の交換 ID、
//   {card} {card2} は自分の名刺の 1・2 枚目の ID、{qr} は相手（渡辺 さくら）の名刺の交換用 QR の中身に置き換わる
//   （読み取り後の確認画面: "/card-preview?qrData={qr}&selectedCardId={card}"）。
// - パスの後ろに |click:<文字> |wait:<ms> |fill:<placeholder>=<値> |press:<キー> |scroll:<px> を続けると、撮る前に順に行う。
// - 画像は <out>/<番号>-<パス>.png（既定の out は %TEMP%/flocka-shots/<port>）。
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { launchBrowser } from './lib/browser.mjs';

const ACCOUNTS = {
  a: 'design-a@flocka.local',
  b: 'design-b@flocka.local',
};
const PASSWORD = 'flocka-design-1';

const argv = process.argv.slice(2);
const flags = {};
const positional = [];
for (let index = 0; index < argv.length; index += 1) {
  const value = argv[index];
  if (value.startsWith('--')) flags[value.slice(2)] = argv[++index];
  else positional.push(value);
}

const [port, ...paths] = positional;
if (!port || !/^\d+$/.test(port) || paths.length === 0) {
  console.error('使い方: node scripts/shoot.mjs <port> <path...> [--account a|b|none] [--out <dir>]');
  process.exit(1);
}

const account = flags.account ?? 'a';
const api = (flags.api ?? 'http://127.0.0.1:8787').replace(/\/$/, '');
const outDir = flags.out ?? join(tmpdir(), 'flocka-shots', port);
const settle = Number(flags.wait ?? 1200);
const origin = `http://localhost:${port}`;

async function apiRequest(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: {
      Origin: origin,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${JSON.stringify(json)}`);
  return json;
}

async function partnerQr() {
  const login = await apiRequest('/auth/login', { method: 'POST', body: { email: 'design-sakura@flocka.local', password: PASSWORD } });
  const token = login.data.token;
  const cards = await apiRequest('/cards', { token });
  const cardId = cards.data?.[0]?.id;
  if (!cardId) return undefined;
  const qr = await apiRequest('/exchanges/qr/generate', { token, method: 'POST', body: { cardId, expiresIn: 3600 } });
  return qr.data?.qrData;
}

async function signIn() {
  if (account === 'none') return { token: null, ids: {} };
  const email = ACCOUNTS[account] ?? account;
  const login = await apiRequest('/auth/login', { method: 'POST', body: { email, password: PASSWORD } }).catch((error) => {
    throw new Error(`見本アカウントでログインできません（先に scripts/seed-design.mjs --local を流す）: ${error.message}`);
  });
  const token = login.data.token;
  const [exchanges, cards] = await Promise.all([
    apiRequest('/exchanges', { token }),
    apiRequest('/cards', { token }),
  ]);
  const exchangeList = exchanges.data?.collections ?? [];
  const cardList = cards.data ?? [];
  return {
    token,
    ids: {
      exchange: exchangeList[0]?.id,
      exchange2: exchangeList[1]?.id,
      card: cardList[0]?.id,
      card2: cardList[1]?.id,
    },
  };
}

async function fillIds(path, ids) {
  if (path.includes('{qr}') && !ids.qr) ids.qr = await partnerQr();
  return path.replace(/\{(\w+)\}/g, (_, key) => {
    if (!ids[key]) throw new Error(`{${key}} の値がありません（account=${account}）`);
    return encodeURIComponent(ids[key]);
  });
}

const fileName = (index, spec) => `${String(index + 1).padStart(2, '0')}-${spec
  .replace(/\{(\w+)\}/g, '$1')
  .replace(/^\//, '')
  .replace(/[^\w\-぀-ヿ一-龯]+/g, '_')
  .replace(/_+$/, '')
  .slice(0, 80) || 'root'}.png`;

async function runSteps(page, steps) {
  for (const step of steps) {
    const [kind, ...rest] = step.split(':');
    const arg = rest.join(':');
    if (kind === 'click') await page.getByText(arg, { exact: true }).first().click();
    else if (kind === 'wait') await page.waitForTimeout(Number(arg));
    else if (kind === 'press') await page.keyboard.press(arg);
    else if (kind === 'scroll') await page.mouse.wheel(0, Number(arg));
    else if (kind === 'fill') {
      const [placeholder, value] = arg.split('=');
      await page.getByPlaceholder(placeholder).first().fill(value ?? '');
    } else throw new Error(`知らない操作: ${step}`);
    await page.waitForTimeout(250);
  }
}

async function main() {
  const reachable = await fetch(origin).then((response) => response.ok, () => false);
  if (!reachable) {
    console.error(`${origin} に繋がりません。先に \`npx expo start --web --port ${port}\` を動かしてください。`);
    process.exit(1);
  }

  const { token, ids } = await signIn();
  await mkdir(outDir, { recursive: true });
  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    colorScheme: 'light',
  });
  await context.addInitScript((value) => {
    try {
      if (value) window.localStorage.setItem('authToken', value);
      else window.localStorage.removeItem('authToken');
    } catch {}
  }, token);

  const page = await context.newPage();
  page.on('pageerror', (error) => console.warn(`  [pageerror] ${error.message.split('\n')[0]}`));
  const written = [];
  try {
    for (const [index, spec] of paths.entries()) {
      const [rawPath, ...steps] = spec.split('|');
      const path = await fillIds(rawPath, ids);
      // 初回はバンドルの組み立てに時間がかかる
      await page.goto(`${origin}${path}`, { waitUntil: 'networkidle', timeout: 180_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(settle);
      await runSteps(page, steps);
      await page.waitForTimeout(300);
      const file = join(outDir, fileName(index, spec));
      await page.screenshot({ path: file });
      written.push(file);
      console.log(`${path} -> ${file}`);
    }
  } finally {
    await browser.close();
  }
  return written;
}

await main();
