import { listProfiles, updateProfile } from './profiles';
import { login, requireMember } from './auth';
import { createExpense, deleteExpense, listExpenses, resetRate, setRate, updateExpense } from './expenses';
import { getCrowd, getFlight } from './airport';
import { weatherAlerts } from './jma';
import { getRates } from './rates';
import { HttpError, corsHeaders, json, withCors, type Env } from './http';
import { deletePhoto, listPhotos, serveImage, updatePhoto, uploadPhoto } from './photos';
import { pushKey, runCron, subscribe, testPush, unsubscribe } from './notify';
import { deleteEsim, getEsim, putEsim } from './esim';
import { deleteVjw, getVjw, putVjw } from './vjw';
import { earnStamp, listStamps } from './stamps';
import { createPhotoComment, deletePhotoComment, listPhotoComments, listPhotoLikes, setPhotoLike } from './likes';

async function route(req: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(req.url);
  const m = req.method;
  const seg = pathname.split('/').filter(Boolean);

  if (m === 'GET' && pathname === '/health') return json({ ok: true });
  if (m === 'POST' && pathname === '/auth') return login(req, env);
  if (m === 'GET' && pathname === '/push/key') return pushKey(env);
  // 공개 실시간 정보 (외부 API 키는 Worker에만)
  if (m === 'GET' && pathname === '/live/weather-alerts') return json(await weatherAlerts(), 200, { 'Cache-Control': 'public, max-age=300' });
  if (m === 'GET' && pathname === '/live/flight') return getFlight(req, env);
  if (m === 'GET' && pathname === '/live/crowd') return getCrowd(req, env);
  if (m === 'GET' && pathname === '/rates') return getRates(env);
  // 이미지는 <img>로 불러오므로 헤더 대신 서명 URL로 검증
  if (m === 'GET' && seg[0] === 'img' && seg.length === 3) return serveImage(req, env, seg[1], seg[2]);

  const member = await requireMember(req, env);

  if (m === 'GET' && pathname === '/photo-likes') return listPhotoLikes(env, member);
  if (seg[0] === 'photos' && seg.length === 3 && seg[2] === 'like' && (m === 'PUT' || m === 'DELETE')) {
    return setPhotoLike(env, seg[1], member, m === 'PUT');
  }
  if (seg[0] === 'photos' && seg[2] === 'comments') {
    if (seg.length === 3 && m === 'GET') return listPhotoComments(env, seg[1]);
    if (seg.length === 3 && m === 'POST') return createPhotoComment(req, env, seg[1], member);
    if (seg.length === 4 && m === 'DELETE') return deletePhotoComment(env, seg[1], seg[3], member);
  }

  if (m === 'GET' && pathname === '/profiles') return listProfiles(env);
  if ((m === 'PUT' || m === 'DELETE') && pathname === '/profiles/me') return updateProfile(req, env, member);

  if (pathname === '/vjw/me') {
    if (m === 'GET') return getVjw(env, member);
    if (m === 'PUT') return putVjw(req, env, member);
    if (m === 'DELETE') return deleteVjw(env, member);
  }

  if (pathname === '/esim/me') {
    if (m === 'GET') return getEsim(env, member);
    if (m === 'PUT') return putEsim(req, env, member);
    if (m === 'DELETE') return deleteEsim(env, member);
  }

  if (m === 'GET' && pathname === '/me') return json({ member });
  if (m === 'GET' && pathname === '/flight-booking') return json({ reference: env.FLIGHT_BOOKING_REFERENCE ?? null }, 200, { 'Cache-Control': 'private, no-store' });
  if (m === 'GET' && pathname === '/stamps') return listStamps(env);
  if (m === 'POST' && pathname === '/stamps') return earnStamp(req, env, member);

  if (seg[0] === 'expenses') {
    if (seg.length === 1 && m === 'GET') return listExpenses(env);
    if (seg.length === 1 && m === 'POST') return createExpense(req, env, member);
    if (seg.length === 2 && m === 'PUT') return updateExpense(req, env, seg[1]);
    if (seg.length === 2 && m === 'DELETE') return deleteExpense(env, seg[1]);
  }
  if (m === 'PUT' && pathname === '/settings/rate') return setRate(req, env);
  if (m === 'DELETE' && pathname === '/settings/rate') return resetRate(env);

  if (seg[0] === 'photos') {
    if (seg.length === 1 && m === 'GET') return listPhotos(req, env);
    if (seg.length === 1 && m === 'POST') return uploadPhoto(req, env, member);
    if (seg.length === 2 && m === 'PUT') return updatePhoto(req, env, seg[1], member);
    if (seg.length === 2 && m === 'DELETE') return deletePhoto(env, seg[1], member);
  }

  if (m === 'POST' && pathname === '/push/subscribe') return subscribe(req, env, member);
  if (m === 'DELETE' && pathname === '/push/subscribe') return unsubscribe(req, env);
  if (m === 'POST' && pathname === '/push/test') return testPush(req, env, member);

  throw new HttpError(404, '없는 주소예요');
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(req, env);
    // 프리플라이트는 인증 전에 바로 응답
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      return withCors(await route(req, env), cors);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      const message = e instanceof HttpError ? e.message : '서버 오류가 났어요';
      if (status === 500) console.error(e);
      return withCors(json({ error: message }, status), cors);
    }
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runCron(env).catch((e) => console.error('cron', e)));
  },
} satisfies ExportedHandler<Env>;
