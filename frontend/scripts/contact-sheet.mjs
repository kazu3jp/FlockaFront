#!/usr/bin/env node
// 撮った画面を 1 枚の一覧画像にまとめる。
//   node scripts/contact-sheet.mjs <画像のフォルダ> <出力.png> [--cols 5] [--title 見出し]
import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { launchBrowser } from './lib/browser.mjs';

const argv = process.argv.slice(2);
const flags = {};
const positional = [];
for (let index = 0; index < argv.length; index += 1) {
  if (argv[index].startsWith('--')) flags[argv[index].slice(2)] = argv[++index];
  else positional.push(argv[index]);
}
const [dir, out] = positional;
if (!dir || !out) {
  console.error('使い方: node scripts/contact-sheet.mjs <dir> <out.png> [--cols 5] [--title 見出し]');
  process.exit(1);
}
const cols = Number(flags.cols ?? 5);
const files = (await readdir(dir)).filter((file) => file.endsWith('.png') && join(dir, file) !== out).sort();
const tiles = await Promise.all(files.map(async (file) => ({
  label: basename(file, '.png'),
  src: `data:image/png;base64,${(await readFile(join(dir, file))).toString('base64')}`,
})));

const width = 300;
const html = `<!doctype html><meta charset="utf-8"><style>
body { margin: 0; padding: 32px; background: #E9EDF1; font: 14px system-ui, sans-serif; color: #111113; width: ${cols * (width + 24) + 40}px; }
h1 { margin: 0 0 24px; font-size: 22px; }
.grid { display: grid; grid-template-columns: repeat(${cols}, ${width}px); gap: 28px 24px; }
figure { margin: 0; } img { width: ${width}px; border-radius: 18px; box-shadow: 0 8px 24px rgba(0,0,0,.12); display: block; }
figcaption { margin-top: 8px; color: #4A4A52; font-size: 13px; word-break: break-all; }
</style><h1>${flags.title ?? basename(dir)}</h1><div class="grid">${tiles
  .map((tile) => `<figure><img src="${tile.src}"><figcaption>${tile.label}</figcaption></figure>`)
  .join('')}</div>`;

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: out, fullPage: true });
  console.log(`wrote ${out}（${tiles.length} 枚）`);
} finally {
  await browser.close();
}
