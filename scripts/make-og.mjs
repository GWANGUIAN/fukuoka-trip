// Compose the share card from the Naka River photograph.
import sharp from 'sharp';
import opentype from 'opentype.js';
import { readFile } from 'node:fs/promises';

const bytes = await readFile('assets/fonts/Jua-Regular.ttf');
const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
function line(text, y, size) {
  return `<path fill="#faf8f1" d="${font.getPath(text, 84, y, size).toPathData(2)}"/>`;
}
const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><linearGradient id="shade" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#102338" stop-opacity=".09"/><stop offset="1" stop-color="#091b2f" stop-opacity=".94"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#shade)"/>
  ${line('지연이와 아이들의', 375, 44)}
  ${line('후쿠오카 여행', 472, 94)}
  <text x="85" y="537" fill="#faf8f1" font-family="Arial, sans-serif" font-size="32" font-weight="bold" letter-spacing="1">2027.01.22 - 01.24</text>
</svg>`);
await sharp('public/naka-river.webp').resize(1200, 630).composite([{input: overlay}]).png().toFile('public/og-image.png');
