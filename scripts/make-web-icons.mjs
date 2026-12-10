// assets/icon-only.png → public/ 웹 아이콘(파비콘·PWA·apple-touch) 일괄 생성
// 사용: npm run icons:web
import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import { writeFile } from 'node:fs/promises';

const SRC = 'assets/icon-only.png';
const BG = '#79c8f9';

const out = [
  ['public/favicon-32.png', 32],
  ['public/apple-touch-icon.png', 180],
  ['public/pwa-192.png', 192],
  ['public/pwa-512.png', 512],
];

for (const [file, size] of out) {
  await sharp(SRC).resize(size, size).flatten({ background: BG }).png().toFile(file);
  console.log('✔', file);
}

// maskable: 그림을 80% 크기로 줄여 가운데 배치
const inner = await sharp(SRC).resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: BG } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile('public/maskable-512.png');
console.log('✔ public/maskable-512.png');

const icoSizes = await Promise.all([16, 32, 48].map((s) => sharp(SRC).resize(s, s).png().toBuffer()));
await writeFile('public/favicon.ico', await pngToIco(icoSizes));
console.log('✔ public/favicon.ico');

// 알림 배지는 안드로이드가 알파 채널만 사용하므로 비행기 실루엣을 사용한다.
const badge = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><path fill="white" d="M68 32 42 26 31 7h-7l5 19-14 1-7-7H3l4 13-4 13h5l7-7 14 1-5 19h7l11-19 26-6c3-1 3-3 0-4z"/></svg>`);
await sharp(badge).resize(72, 72).png().toFile('public/notification-badge.png');
