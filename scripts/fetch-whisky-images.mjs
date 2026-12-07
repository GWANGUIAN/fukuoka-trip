// 위스키 병 사진 수집 → public/whisky/<id>.webp (높이 480px)
// 사용: node scripts/fetch-whisky-images.mjs [id ...]   (id를 주면 그것만 다시 받음)
// scripts/whisky-images.json: { queries: {id: 검색어}, overrides: {id: 이미지 URL}, sources: {id: 사용한 URL} }
// overrides에 URL을 넣으면 검색 대신 그 사진을 쓴다 (검색 결과가 엉뚱할 때).
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const CONFIG = 'scripts/whisky-images.json';
const OUT = 'public/whisky';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
// 경매·중고 사진은 배경이 지저분해서 뒤로 미룸
const LOW = /catawiki|auction|yimg|reddit|redd\.it|pinimg|mercdn|karousell|invaluable|sothebys|lot-art|picclick|heic/i;

const cfg = JSON.parse(await readFile(CONFIG, 'utf8'));
cfg.sources ??= {};
cfg.overrides ??= {};
const only = process.argv.slice(2);
await mkdir(OUT, { recursive: true });

async function search(q) {
  const url = `https://www.bing.com/images/search?q=${encodeURIComponent(q + ' bottle')}&qft=+filterui:aspect-tall`;
  const html = await (await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US' } })).text();
  const urls = [...html.matchAll(/murl&quot;:&quot;(.*?)&quot;/g)].map((m) => m[1].replace(/&amp;/g, '&')).slice(0, 10);
  return [...urls.filter((u) => !LOW.test(u)), ...urls.filter((u) => LOW.test(u))];
}

async function save(id, url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: new URL(url).origin }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const img = sharp(buf).rotate();
  const meta = await img.metadata();
  if (!meta.width || meta.width < 150) throw new Error('too small');
  await img
    .trim({ threshold: 12 })
    .resize({ height: 480, width: 360, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 76 })
    .toFile(`${OUT}/${id}.webp`);
}

const failed = [];
for (const [id, q] of Object.entries(cfg.queries)) {
  if (only.length && !only.includes(id)) continue;
  const candidates = cfg.overrides[id] ? [cfg.overrides[id]] : await search(q).catch(() => []);
  let ok = false;
  for (const url of candidates.slice(0, 6)) {
    try {
      await save(id, url);
      cfg.sources[id] = url;
      ok = true;
      console.log('ok  ', id);
      break;
    } catch (e) {
      console.log('skip', id, String(e.message ?? e).slice(0, 60));
    }
  }
  if (!ok) failed.push(id);
  await new Promise((r) => setTimeout(r, 400));
}
await writeFile(CONFIG, JSON.stringify(cfg, null, 2) + '\n');
console.log(failed.length ? `실패: ${failed.join(', ')}` : '전부 완료');
