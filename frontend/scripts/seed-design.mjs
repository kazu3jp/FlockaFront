#!/usr/bin/env node
// 見た目の確認用の見本データを、ローカルの backend（wrangler dev --local）に入れる。
//
//   node scripts/seed-design.mjs --local [--api http://127.0.0.1:8787] [--persist-to <dir>]
//
// - 本番に向かないよう、--local が無いと何もしない。API も localhost / 127.0.0.1 以外は拒否する。
// - 何度でも流せる。見本アカウントの名刺をいったん消して（交換も一緒に消える）作り直す。
// - メール確認済みにする・交換日をずらす部分は `wrangler d1 execute --local` で直接 SQL を流す。
//   backend を別のワークツリーで動かしているときは、そのワークツリーの backend で
//   `--persist-to <そのワークツリー>/backend/.wrangler/state` を指定する。
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const backendDir = join(here, '..', '..', 'backend');
const cardsDir = join(here, 'sample-cards');

const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};

if (!args.includes('--local')) {
  console.error('ローカル専用です。`node scripts/seed-design.mjs --local` のように --local を付けてください。');
  process.exit(1);
}

const api = (option('--api') ?? 'http://127.0.0.1:8787').replace(/\/$/, '');
if (!['localhost', '127.0.0.1'].includes(new URL(api).hostname)) {
  console.error(`ローカル以外の API には流せません: ${api}`);
  process.exit(1);
}
const persistTo = option('--persist-to');

export const PASSWORD = 'flocka-design-1';

// 見本のアカウント。A と B が主役で、残りはアルバムを埋めるための相手。
const people = {
  a: { email: 'design-a@flocka.local', name: '山田 花子' },
  b: { email: 'design-b@flocka.local', name: '佐藤 蓮' },
  kenji: { email: 'design-kenji@flocka.local', name: 'Kenji Tanaka' },
  sakura: { email: 'design-sakura@flocka.local', name: '渡辺 さくら' },
  takumi: { email: 'design-takumi@flocka.local', name: '中村 拓海' },
  mio: { email: 'design-mio@flocka.local', name: 'Mio Kobayashi' },
};

const cards = [
  { key: 'aPhoto', owner: 'a', file: 'hanako-photo.jpg', card_name: '写真部', bio: '写真部 · 3年。街と夕方の光を撮っています。',
    links: [{ title: 'Instagram', url: 'https://instagram.com/hanako' }] },
  { key: 'aDesign', owner: 'a', file: 'hanako-design.jpg', card_name: 'デザイン研究会', bio: 'デザイン研究会。UI と紙もの。',
    links: [{ title: 'Portfolio', url: 'https://hanako.design' }, { title: 'X', url: 'https://x.com/hanako' }] },
  { key: 'bUi', owner: 'b', file: 'ren-ui.jpg', card_name: '佐藤 蓮', bio: 'UIデザイナー。アプリの画面と動きを作っています。',
    links: [{ title: 'Dribbble', url: 'https://dribbble.com/ren' }] },
  { key: 'bBand', owner: 'b', file: 'ren-band.jpg', card_name: '佐藤 蓮（軽音）', bio: '軽音サークルでギター。月一でライブ。' },
  { key: 'kenji', owner: 'kenji', file: 'kenji.jpg', card_name: 'Kenji Tanaka', bio: 'Software Engineer. Rust と TypeScript。',
    links: [{ title: 'GitHub', url: 'https://github.com/kenji' }] },
  { key: 'sakura', owner: 'sakura', file: 'sakura.jpg', card_name: '渡辺 さくら', bio: '編集者。エッセイと写真集の担当。' },
  { key: 'takumi', owner: 'takumi', file: 'takumi.jpg', card_name: '中村 拓海', bio: 'プロダクトマネージャー。',
    links: [{ title: 'LinkedIn', url: 'https://www.linkedin.com/in/takumi' }] },
  { key: 'mio', owner: 'mio', file: 'mio.jpg', card_name: 'Mio Kobayashi', bio: 'Illustrator. 本の表紙と広告。',
    links: [{ title: 'Web', url: 'https://mio-illust.com' }] },
];

// 交換（だれが・どの名刺を・自分のどの名刺で・いつ）。日付は月をまたぐようにずらす。
const exchanges = [
  { owner: 'a', card: 'bUi', myCard: 'aDesign', at: '2026-12-02 18:40:00', location: '技育祭 2026',
    memo: 'UIの話で盛り上がった。次の作品展に誘ってもらったので、12月に行く。' },
  { owner: 'a', card: 'kenji', myCard: 'aDesign', at: '2026-11-28 13:10:00', location: '渋谷 ハッカソン',
    memo: 'バックエンド担当。名刺アプリの API の話を聞きたい。' },
  { owner: 'a', card: 'bBand', myCard: 'aPhoto', at: '2026-11-09 20:05:00', location: '学園祭ライブ' },
  { owner: 'a', card: 'sakura', myCard: 'aPhoto', at: '2026-10-21 15:30:00', location: '神保町ブックフェア',
    memo: '写真集の企画。ポートフォリオを送る。' },
  { owner: 'a', card: 'takumi', myCard: 'aDesign', at: '2026-10-03 11:00:00', location: 'インターン説明会' },
  { owner: 'a', card: 'mio', myCard: 'aPhoto', at: '2026-08-17 16:45:00', location: 'コミティア',
    memo: '表紙のイラストがとても良かった。' },
  { owner: 'b', card: 'aDesign', myCard: 'bUi', at: '2026-12-02 18:41:00', location: '技育祭 2026',
    memo: '写真もデザインもやっている。作品展に誘った。' },
  { owner: 'b', card: 'aPhoto', myCard: 'bBand', at: '2026-11-09 20:06:00', location: '学園祭ライブ' },
  { owner: 'b', card: 'kenji', myCard: 'bUi', at: '2026-11-15 10:20:00' },
  { owner: 'b', card: 'takumi', myCard: 'bUi', at: '2026-09-30 19:00:00', location: 'デザイナー交流会' },
];

async function request(path, { token, method = 'GET', body, form } = {}) {
  // Better Auth は Origin を確かめるので、ローカルの Expo の Origin を付ける
  const headers = { Origin: 'http://localhost:8081' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${api}${path}`, {
    method,
    headers,
    body: form ?? (body ? JSON.stringify(body) : undefined),
  });
  const json = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, json };
}

function sql(command) {
  // シェルを通さずに wrangler を直接起動する（Windows でも引数が崩れないように）
  const wrangler = join(backendDir, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  const wranglerArgs = [wrangler, 'd1', 'execute', 'DB', '--config', 'wrangler.local.jsonc', '--local', '--command', command];
  if (persistTo) wranglerArgs.push('--persist-to', persistTo);
  execFileSync(process.execPath, wranglerArgs, { cwd: backendDir, stdio: ['ignore', 'ignore', 'inherit'] });
}

const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;

async function main() {
  const health = await request('/').catch(() => null);
  if (!health?.ok) {
    console.error(`backend に繋がりません: ${api}\n先に \`npm --prefix backend run dev\` で起動してください。`);
    process.exit(1);
  }

  console.log('1/5 アカウントを作る');
  for (const person of Object.values(people)) {
    const { status, json } = await request('/auth/register', {
      method: 'POST',
      body: { email: person.email, password: PASSWORD, name: person.name },
    });
    if (status !== 201 && status !== 422 && status !== 400) {
      throw new Error(`register ${person.email}: ${status} ${JSON.stringify(json)}`);
    }
  }
  const emails = Object.values(people).map((person) => quote(person.email)).join(',');
  sql(`UPDATE users SET email_verified = 1 WHERE email IN (${emails})`);

  console.log('2/5 ログイン');
  const tokens = {};
  for (const [key, person] of Object.entries(people)) {
    const { ok, json } = await request('/auth/login', { method: 'POST', body: { email: person.email, password: PASSWORD } });
    if (!ok) throw new Error(`login ${person.email}: ${JSON.stringify(json)}`);
    tokens[key] = json.data.token;
  }

  console.log('3/5 前の見本の名刺を消す');
  for (const key of Object.keys(people)) {
    const { json } = await request('/cards', { token: tokens[key] });
    for (const card of json.data ?? []) {
      await request(`/cards/${card.id}`, { token: tokens[key], method: 'DELETE' });
    }
  }

  console.log('4/5 名刺の画像を上げて名刺を作る');
  const cardIds = {};
  for (const card of cards) {
    const bytes = await readFile(join(cardsDir, card.file));
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: 'image/jpeg' }), card.file);
    const upload = await request('/cards/upload', { token: tokens[card.owner], method: 'POST', form });
    if (!upload.ok) throw new Error(`upload ${card.file}: ${JSON.stringify(upload.json)}`);
    const created = await request('/cards', {
      token: tokens[card.owner],
      method: 'POST',
      body: { card_name: card.card_name, bio: card.bio, image_key: upload.json.data.fileKey, links: card.links },
    });
    if (!created.ok) throw new Error(`create ${card.card_name}: ${JSON.stringify(created.json)}`);
    cardIds[card.key] = created.json.data.id;
  }

  console.log('5/5 交換する');
  const dated = [];
  for (const exchange of exchanges) {
    const { ok, json } = await request('/exchanges', {
      token: tokens[exchange.owner],
      method: 'POST',
      body: {
        collected_card_id: cardIds[exchange.card],
        my_card_id: cardIds[exchange.myCard],
        memo: exchange.memo,
        location_name: exchange.location,
      },
    });
    if (!ok) throw new Error(`exchange ${exchange.owner} <- ${exchange.card}: ${JSON.stringify(json)}`);
    dated.push(`UPDATE exchanges SET created_at = ${quote(exchange.at)} WHERE id = ${quote(json.data.exchangeId)};`);
  }
  // 名刺の作成日も交換より前に揃える
  dated.push(`UPDATE cards SET created_at = '2026-07-01 09:00:00' WHERE id IN (${Object.values(cardIds).map(quote).join(',')});`);
  sql(dated.join(' '));

  console.log('\n見本データを入れました。');
  console.log(`  A: ${people.a.email} / ${PASSWORD}（名刺 2 枚・アルバム 6 枚）`);
  console.log(`  B: ${people.b.email} / ${PASSWORD}（名刺 2 枚・アルバム 4 枚）`);
}

await main();
