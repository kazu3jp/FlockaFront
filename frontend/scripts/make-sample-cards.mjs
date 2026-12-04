#!/usr/bin/env node
// 見た目の確認用に、本物らしい名刺画像（910x550 JPEG）を作る。
// 使い方: node scripts/make-sample-cards.mjs   → scripts/sample-cards/*.jpg
// HTML/CSS で描いた名刺を Playwright で撮る（追加の画像ライブラリは使わない）。
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { launchBrowser } from './lib/browser.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, 'sample-cards');
const fontDir = join(here, '..', 'node_modules', '@expo-google-fonts', 'zen-kaku-gothic-new');
const font = (weight, name) => `@font-face { font-family: Zen; font-weight: ${weight}; src: url('${pathToFileURL(join(fontDir, name, `ZenKakuGothicNew_${name}.ttf`)).href}'); }`;

// 写真風の地（重ねたグラデーション）と文字の色・配置
export const sampleCards = [
  {
    file: 'hanako-photo.jpg',
    name: '山田 花子', role: '写真部 · 3年', handle: '@hanako', tag: 'PHOTO CLUB',
    ink: '#FFFFFF', align: 'bottom',
    bg: `radial-gradient(circle at 78% 38%, rgba(255,236,190,0.95) 0 5%, rgba(255,190,120,0.55) 12%, rgba(255,140,90,0) 34%),
         linear-gradient(180deg, #2C3E66 0%, #7C5C8A 38%, #E58F6B 66%, #F4C27A 80%, #3B2E3A 81%, #1E1A22 100%)`,
    extra: `<div class="hills"></div>`,
  },
  {
    file: 'hanako-design.jpg',
    name: '山田 花子', role: 'デザイン研究会', handle: 'hanako.design', tag: 'DESIGN LAB',
    ink: '#1C1C22', align: 'top',
    bg: `radial-gradient(circle at 85% 80%, rgba(255,255,255,0.9) 0 8%, rgba(255,255,255,0) 30%),
         radial-gradient(circle at 20% 110%, #F3B6C8 0, rgba(243,182,200,0) 55%),
         radial-gradient(circle at 100% 0%, #C9C3F2 0, rgba(201,195,242,0) 60%),
         linear-gradient(135deg, #F7EFEA 0%, #EFE6F4 100%)`,
    extra: `<div class="ring" style="right:90px;bottom:70px;width:230px;height:230px"></div>`,
  },
  {
    file: 'ren-ui.jpg',
    name: '佐藤 蓮', role: 'UIデザイナー', handle: '@ren_sato', tag: 'INTERFACE',
    ink: '#FFFFFF', align: 'bottom',
    bg: `radial-gradient(ellipse at 30% 20%, rgba(120,220,220,0.55) 0, rgba(120,220,220,0) 45%),
         radial-gradient(ellipse at 90% 90%, rgba(10,40,60,0.9) 0, rgba(10,40,60,0) 60%),
         linear-gradient(160deg, #0F5E6E 0%, #0B3A4E 55%, #08202E 100%)`,
    extra: `<div class="waves"></div>`,
  },
  {
    file: 'ren-band.jpg',
    name: '佐藤 蓮', role: '軽音サークル · ギター', handle: '@ren_gt', tag: 'LIVE',
    ink: '#FFFFFF', align: 'bottom',
    bg: `radial-gradient(circle at 18% 30%, rgba(255,80,140,0.75) 0 3%, rgba(255,80,140,0) 18%),
         radial-gradient(circle at 42% 18%, rgba(255,210,90,0.7) 0 2.5%, rgba(255,210,90,0) 14%),
         radial-gradient(circle at 70% 34%, rgba(90,170,255,0.7) 0 3%, rgba(90,170,255,0) 16%),
         radial-gradient(circle at 88% 14%, rgba(255,255,255,0.6) 0 1.5%, rgba(255,255,255,0) 10%),
         linear-gradient(180deg, #1A1030 0%, #2A1240 55%, #120A1C 100%)`,
    extra: `<div class="beam"></div>`,
  },
  {
    file: 'kenji.jpg',
    name: 'Kenji Tanaka', role: 'Software Engineer', handle: 'kenji.dev', tag: 'ENGINEERING',
    ink: '#E8F1FF', align: 'top',
    bg: `linear-gradient(rgba(120,160,255,0.08) 1px, transparent 1px) 0 0 / 46px 46px,
         linear-gradient(90deg, rgba(120,160,255,0.08) 1px, transparent 1px) 0 0 / 46px 46px,
         radial-gradient(circle at 80% 85%, rgba(80,120,255,0.55) 0, rgba(80,120,255,0) 45%),
         linear-gradient(150deg, #0E1630 0%, #141F44 60%, #0A1024 100%)`,
    extra: '',
  },
  {
    file: 'sakura.jpg',
    name: '渡辺 さくら', role: '編集者 · 出版社', handle: 'sakura@henshu.jp', tag: 'EDITORIAL',
    ink: '#2A2226', align: 'bottom',
    bg: `radial-gradient(circle at 82% 26%, rgba(240,150,170,0.85) 0, rgba(240,150,170,0) 38%),
         radial-gradient(circle at 62% 8%, rgba(250,205,215,0.9) 0, rgba(250,205,215,0) 30%),
         linear-gradient(180deg, #FBF6EE 0%, #F4ECDF 100%)`,
    extra: `<div class="petals"></div>`,
  },
  {
    file: 'takumi.jpg',
    name: '中村 拓海', role: 'プロダクトマネージャー', handle: '@takumi_pm', tag: 'PRODUCT',
    ink: '#FFFFFF', align: 'top',
    bg: `linear-gradient(180deg, #8DB6D9 0%, #C9D9E6 38%, #EED9C4 56%, #6E8597 57%, #4E6475 74%, #2F3F4C 100%)`,
    extra: `<div class="peaks"></div>`,
  },
  {
    file: 'mio.jpg',
    name: 'Mio Kobayashi', role: 'Illustrator', handle: 'mio-illust.com', tag: 'ILLUSTRATION',
    ink: '#1D1A16', align: 'bottom',
    bg: `radial-gradient(circle at 85% 20%, #FF7A45 0 18%, rgba(255,122,69,0) 18.5%),
         radial-gradient(circle at 66% 62%, #FFD15C 0 22%, rgba(255,209,92,0) 22.5%),
         radial-gradient(circle at 96% 92%, #3A7BD5 0 16%, rgba(58,123,213,0) 16.5%),
         linear-gradient(135deg, #FFF4E2 0%, #FBE7CF 100%)`,
    extra: '',
  },
];

const html = (card) => `<!doctype html><html><head><meta charset="utf-8"><style>
${font(400, '400Regular')}
${font(700, '700Bold')}
* { box-sizing: border-box; margin: 0; }
body { width: 910px; height: 550px; font-family: Zen, sans-serif; }
.card { position: relative; width: 910px; height: 550px; overflow: hidden; background: ${card.bg}; color: ${card.ink}; }
.grain { position: absolute; inset: 0; opacity: .16; mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
.text { position: absolute; left: 64px; right: 64px; display: flex; flex-direction: column; gap: 10px; }
.top { top: 64px; } .bottom { bottom: 60px; }
.tag { position: absolute; right: 64px; ${card.align === 'top' ? 'bottom: 60px' : 'top: 56px'}; font-size: 20px; font-weight: 700; letter-spacing: 8px; opacity: .8; }
.name { font-size: 64px; font-weight: 700; letter-spacing: 2px; line-height: 1.15; }
.role { font-size: 26px; opacity: .9; }
.handle { font-size: 22px; opacity: .75; margin-top: 4px; }
.shade { position: absolute; inset: 0; background: ${card.ink === '#FFFFFF' ? `linear-gradient(${card.align === 'bottom' ? '0deg' : '180deg'}, rgba(0,0,0,.35), rgba(0,0,0,0) 55%)` : 'none'}; }
.hills { position: absolute; left: -40px; right: -40px; bottom: 0; height: 150px; background: #1E1A22;
  clip-path: polygon(0 60%, 12% 40%, 24% 55%, 38% 30%, 52% 52%, 66% 36%, 80% 58%, 92% 42%, 100% 50%, 100% 100%, 0 100%); }
.ring { position: absolute; border-radius: 50%; border: 2px solid rgba(28,28,34,.18); }
.waves { position: absolute; inset: 0; background:
  repeating-radial-gradient(ellipse at 110% 120%, rgba(255,255,255,.07) 0 2px, rgba(255,255,255,0) 2px 26px); }
.beam { position: absolute; left: 40%; top: -20%; width: 60%; height: 140%; transform: rotate(18deg);
  background: linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.12), rgba(255,255,255,0)); filter: blur(8px); }
.petals { position: absolute; inset: 0; background:
  radial-gradient(ellipse 14px 9px at 60% 40%, rgba(232,130,155,.7), transparent),
  radial-gradient(ellipse 10px 7px at 72% 58%, rgba(232,130,155,.6), transparent),
  radial-gradient(ellipse 12px 8px at 88% 52%, rgba(232,130,155,.55), transparent),
  radial-gradient(ellipse 9px 6px at 54% 22%, rgba(232,130,155,.6), transparent); }
.peaks { position: absolute; left: 0; right: 0; bottom: 0; height: 290px; background: linear-gradient(180deg, #5D7486, #2C3B47);
  clip-path: polygon(0 55%, 14% 30%, 26% 48%, 40% 8%, 54% 40%, 63% 26%, 76% 52%, 90% 22%, 100% 38%, 100% 100%, 0 100%); }
</style></head><body><div class="card">
${card.extra}
<div class="shade"></div>
<div class="grain"></div>
<div class="tag">${card.tag}</div>
<div class="text ${card.align}">
  <div class="name">${card.name}</div>
  <div class="role">${card.role}</div>
  <div class="handle">${card.handle}</div>
</div>
</div></body></html>`;

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: { width: 910, height: 550 }, deviceScaleFactor: 1 });
    for (const card of sampleCards) {
      await page.setContent(html(card), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: join(outDir, card.file), type: 'jpeg', quality: 88 });
      console.log(`wrote ${join('scripts', 'sample-cards', card.file)}`);
    }
  } finally {
    await browser.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
