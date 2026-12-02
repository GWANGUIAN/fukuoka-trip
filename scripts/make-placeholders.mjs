// Generate the bridge and river mark for the launcher and launch screens.
import sharp from 'sharp';

const ink = '#162F4B';
const ivory = '#FAF8F1';

function artwork(size, scale, background, stroke = ivory) {
  const offset = (100 - 100 * scale) / 2;
  const mark = `<g transform="translate(${offset} ${offset}) scale(${scale})" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round">
    <path d="M18 49 Q50 8 82 49 M24 43 V55 M76 43 V55"/>
    <path d="M18 65 Q34 57 50 65 T82 65"/>
  </g>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${background ? `<rect width="100" height="100" fill="${background}"/>` : ''}${scale ? mark : ''}</svg>`);
}

for (const [name, size, scale, bg, stroke] of [
  ['icon-only', 1024, 1, ink],
  ['icon-foreground', 1024, 0.78, null],
  ['icon-background', 1024, 0, ink],
  ['splash', 2732, 0.26, ivory, ink],
  ['splash-dark', 2732, 0.26, ink],
]) {
  await sharp(artwork(size, scale, bg, stroke)).png().toFile(`assets/${name}.png`);
}
