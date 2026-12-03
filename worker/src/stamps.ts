import { stampPlace } from '../../src/data/stamps';
import { HttpError, json, readJson, type Env } from './http';

export async function listStamps(env: Env) {
  const rows = await env.DB.prepare('SELECT member, place_id AS placeId, earned_at AS earnedAt FROM stamps ORDER BY earned_at').all();
  return json({ stamps: rows.results });
}

export function validateStampLocation(placeId: string, location: { lat?: unknown; lng?: unknown; accuracy?: unknown; timestamp?: unknown }, now = Date.now()) {
  const place = stampPlace(placeId);
  if (!place) throw new HttpError(404, '스탬프 대상 장소가 아니에요');
  const { lat, lng, accuracy, timestamp } = location;
  if (typeof lat !== 'number' || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
      typeof lng !== 'number' || !Number.isFinite(lng) || Math.abs(lng) > 180 ||
      typeof accuracy !== 'number' || !Number.isFinite(accuracy) || accuracy < 0 ||
      typeof timestamp !== 'number' || !Number.isFinite(timestamp) || timestamp > now + 30_000 || now - timestamp > 60_000) {
    throw new HttpError(400, '현재 위치를 다시 확인해 주세요');
  }
  if (accuracy > 100) throw new HttpError(400, '위치가 부정확해요. 하늘이 보이는 곳에서 다시 시도해 주세요');
  const rad = Math.PI / 180;
  const dLat = (lat - place.lat) * rad;
  const dLng = (lng - place.lng) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(place.lat * rad) * Math.cos(lat * rad) * Math.sin(dLng / 2) ** 2;
  const distance = 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, a)));
  if (distance > place.radius) throw new HttpError(400, '장소에 더 가까이 이동한 뒤 다시 시도해 주세요');
}

export async function earnStamp(req: Request, env: Env, member: string) {
  const body = await readJson<{ placeId?: unknown; lat?: unknown; lng?: unknown; accuracy?: unknown; timestamp?: unknown }>(req);
  if (!body || typeof body.placeId !== 'string') throw new HttpError(400, '장소를 확인해 주세요');
  validateStampLocation(body.placeId, body);
  await env.DB.prepare('INSERT INTO stamps (member, place_id, earned_at) VALUES (?1, ?2, ?3) ON CONFLICT(member, place_id) DO NOTHING')
    .bind(member, body.placeId, new Date().toISOString()).run();
  const stamp = await env.DB.prepare('SELECT member, place_id AS placeId, earned_at AS earnedAt FROM stamps WHERE member = ?1 AND place_id = ?2')
    .bind(member, body.placeId).first();
  return json({ stamp });
}
