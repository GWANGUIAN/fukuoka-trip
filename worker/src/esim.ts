import { isEsimCode, isEsimDays, type Esim } from './esimRules';
import { HttpError, json, memberKey, readJson, type Env } from './http';

// 여행용 eSIM. 활성화 코드만 있으면 누구나 설치할 수 있어 본인 것만 읽고 쓸 수 있다 (남의 코드를 읽는 경로는 없음).
const reply = (esim: Esim | null) => json({ esim }, 200, { 'Cache-Control': 'private, no-store' });

export async function getEsim(env: Env, member: string) {
  const obj = await env.PHOTOS.get(memberKey('esim', member));
  return reply(obj ? await obj.json<Esim>() : null);
}

export async function putEsim(req: Request, env: Env, member: string) {
  const { code, days, startedAt } = await readJson<Partial<Esim>>(req);
  if (!isEsimCode(code)) throw new HttpError(400, 'eSIM 활성화 코드가 올바르지 않아요');
  if (!isEsimDays(days)) throw new HttpError(400, '사용 기간을 확인해 주세요');
  const started = startedAt ? new Date(startedAt) : null;
  if (started && Number.isNaN(started.getTime())) throw new HttpError(400, '시작 시각을 확인해 주세요');
  const esim: Esim = { code, days, startedAt: started?.toISOString() ?? null };
  await env.PHOTOS.put(memberKey('esim', member), JSON.stringify(esim), { httpMetadata: { contentType: 'application/json' } });
  return reply(esim);
}

export async function deleteEsim(env: Env, member: string) {
  await env.PHOTOS.delete(memberKey('esim', member));
  return reply(null);
}
