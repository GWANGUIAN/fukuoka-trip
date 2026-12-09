// 여행지 사진 수집 → public/spots/<id>/<n>.webp (가로 1200px) + src/data/spot-images.json(개수)
// 사용: node scripts/fetch-spot-images.mjs [id ...]   (id를 주면 그것만 다시 받음)
// scripts/spot-images.json: { queries: {id: [검색어...]}, overrides: {id: [URL...]}, sources: {id: [사용한 URL...]} }
import sharp from 'sharp';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const CONFIG = 'scripts/spot-images.json';
const COUNTS = 'src/data/spot-images.json';
const OUT = 'public/spots';
const WANT = 6;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
const LOW = /pinimg|redd\.it|reddit|alamy|shutterstock|istockphoto|dreamstime|123rf|depositphotos|gettyimages|agefotostock|facebook|fbcdn|tiktok|youtube|ytimg|lookaside/i;

const cfg = JSON.parse(await readFile(CONFIG, 'utf8'));
cfg.sources ??= {};
cfg.overrides ??= {};
let counts = {};
try { counts = JSON.parse(await readFile(COUNTS, 'utf8')); } catch {}
const only = process.argv.slice(2);

async function search(q) {
  const url = `https://www.bing.com/images/search?q=${encodeURIComponent(q)}&qft=+filterui:imagesize-large+filterui:aspect-wide&form=IRFLTR`;
  const html = await (await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US' }, signal: AbortSignal.timeout(20000) })).text();
  const urls = [...html.matchAll(/murl&quot;:&quot;(.*?)&quot;/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  return [...urls.filter((u) => !LOW.test(u)), ...urls.filter((u) => LOW.test(u))];
}

async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: new URL(url).origin }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(buf).metadata();
  if (!meta.width || meta.width < 700 || !meta.height || meta.height < 400) throw new Error('too small');
  return buf;
}

for (const [id, qs] of Object.entries(cfg.queries)) {
  if (only.length && !only.includes(id)) continue;
  const dir = `${OUT}/${id}`;
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const urls = [...(cfg.overrides[id] ?? [])];
  for (const q of qs) {
    try { urls.push(...(await search(q)).slice(0, 14)); } catch (e) { console.log('search fail', id, q, String(e.message).slice(0, 40)); }
    await new Promise((r) => setTimeout(r, 300));
  }
  const seen = new Set();
  const used = [];
  let n = 0;
  for (const url of [...new Set(urls)]) {
    if (n >= WANT) break;
    try {
      const buf = await download(url);
      const hash = createHash('md5').update(await sharp(buf).resize(16, 16, { fit: 'fill' }).greyscale().raw().toBuffer()).digest('hex');
      if (seen.has(hash)) continue;
      seen.add(hash);
      n += 1;
      await sharp(buf).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 72 }).toFile(`${dir}/${n}.webp`);
      used.push(url);
    } catch (e) { /* 다음 후보 */ }
  }
  counts[id] = n;
  cfg.sources[id] = used;
  console.log(n >= 4 ? 'ok  ' : 'LOW ', id, n);
}
await writeFile(CONFIG, JSON.stringify(cfg, null, 2) + '\n');
await writeFile(COUNTS, JSON.stringify(counts, null, 2) + '\n');
