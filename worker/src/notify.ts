import { HttpError, bumpUsage, jstDate, json, nowIso, readJson, type Env } from './http';
import { dueNotices, kstToEpoch, type Notice, type NotifyTodo } from './notifyRules';
import { intensityLabel, intensityRank, weatherAlerts } from './jma';
import { refreshRates } from './rates';
import { flightNotices, type NotifyFlight } from './airport';
import { sendPush, type PushSubscriptionJSON, type Vapid } from './webpush';

interface SubRow {
  endpoint: string;
  member: string;
  p256dh: string;
  auth: string;
}

const vapid = (env: Env): Vapid => ({ publicKey: env.VAPID_PUBLIC, privateJwk: env.VAPID_PRIVATE_JWK, subject: env.VAPID_SUBJECT });
const toSub = (r: SubRow): PushSubscriptionJSON => ({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } });
const APP_URL = (env: Env) => env.VAPID_SUBJECT; // 사이트 주소

/** 구독 목록에 보내고 결과 반영 (만료 구독 삭제) */
async function deliver(env: Env, subs: SubRow[], payload: unknown) {
  let ok = 0;
  for (const s of subs) {
    let status = 0;
    try {
      status = await sendPush(toSub(s), payload, vapid(env));
    } catch (e) {
      console.error('push error', e);
    }
    if (status >= 200 && status < 300) {
      ok++;
      await env.DB.prepare('UPDATE push_subs SET last_ok = ?2, fail_count = 0 WHERE endpoint = ?1').bind(s.endpoint, nowIso()).run();
    } else if (status === 404 || status === 410) {
      await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?1').bind(s.endpoint).run();
    } else {
      console.warn('push failed', status, new URL(s.endpoint).host);
      await env.DB.prepare(
        'UPDATE push_subs SET fail_count = fail_count + 1 WHERE endpoint = ?1',
      ).bind(s.endpoint).run();
      await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?1 AND fail_count >= 20').bind(s.endpoint).run();
    }
  }
  return ok;
}

const noticePayload = (env: Env, n: Notice) => ({
  title: n.title,
  body: n.body,
  tag: n.key,
  url: n.url ?? `${APP_URL(env)}#/checklist`,
});

interface NotifySource {
  todos: NotifyTodo[];
  startDate?: string;
  endDate?: string;
  flights?: NotifyFlight[];
}

/** 같은 key는 한 번만: push_sent에 먼저 기록되면(새 key일 때만) 전원에게 보낸다 */
async function broadcast(env: Env, subs: () => Promise<SubRow[]>, key: string, payload: unknown) {
  const r = await env.DB.prepare('INSERT OR IGNORE INTO push_sent (key, sent_at) VALUES (?1, ?2)').bind(key, nowIso()).run();
  if (!r.meta.changes) return;
  const list = await subs();
  const ok = await deliver(env, list, payload);
  console.log('notice', key, `${ok}/${list.length}`);
}

/** 여행 기간(전날 18시 ~ 마지막 날 18시, KST)인지 */
function inTripWindow(src: NotifySource, now: number) {
  if (!src.startDate || !src.endDate) return false;
  return now >= kstToEpoch(`${src.startDate}T18:00`) - 86400_000 && now <= kstToEpoch(`${src.endDate}T18:00`);
}

/** 기상청: 후쿠오카시 경보 이상(하루 1번씩) · 후쿠오카현 진도 4 이상 */
async function jmaNotices(env: Env, subs: () => Promise<SubRow[]>, now: number) {
  const a = await weatherAlerts(now);
  const day = jstDate();
  const url = `${APP_URL(env)}#/info/weather`;
  for (const w of a.warnings) {
    if (w.severity === 'advisory') continue;
    await broadcast(env, subs, `jma:w:${w.code}:${day}`, {
      title: `⚠️ 후쿠오카시 ${w.label}`,
      body: `${w.labelJa} · 일본 기상청 발표. 날씨 탭에서 확인하세요`,
      tag: `jma-w-${w.code}`,
      url,
    });
  }
  for (const q of a.quakes) {
    if (intensityRank(q.intensity) < intensityRank('4')) continue;
    if (now - new Date(q.at).getTime() > 60 * 60_000) continue; // 1시간 넘게 지난 건 버림
    await broadcast(env, subs, `jma:q:${q.id}`, {
      title: `🌏 지진 · 후쿠오카현 ${intensityLabel(q.intensity)}`,
      body: `${q.place}${q.mag != null ? ` 규모 ${q.mag}` : ''}. 흔들림이 멈추면 주변 안전을 확인하세요`,
      tag: `jma-q-${q.id}`,
      url,
    });
  }
}

/** cron: 예약 오픈·할 일 알림 + 환율 갱신 + (여행 기간) 기상특보·지진 + (출발일) 항공편 */
export async function runCron(env: Env, now = Date.now()) {
  const res = await fetch(env.NOTIFY_SOURCE, { cf: { cacheTtl: 300 } } as RequestInit);
  if (!res.ok) throw new Error(`notify.json ${res.status}`);
  const src = (await res.json()) as NotifySource;
  let subsCache: SubRow[] | null = null;
  const subs = async () =>
    (subsCache ??= (await env.DB.prepare('SELECT endpoint, member, p256dh, auth FROM push_subs').all<SubRow>()).results);

  const tasks: [string, () => Promise<unknown>][] = [
    ['todos', async () => {
      const { results: sentRows } = await env.DB.prepare('SELECT key FROM push_sent').all<{ key: string }>();
      for (const n of dueNotices(src.todos, now, new Set(sentRows.map((r) => r.key)))) {
        await broadcast(env, subs, n.key, noticePayload(env, n));
      }
    }],
    ['rates', () => refreshRates(env, now)],
    ['jma', async () => {
      if (inTripWindow(src, now)) await jmaNotices(env, subs, now);
    }],
    ['flights', async () => {
      for (const n of await flightNotices(env, src.flights ?? [], now)) {
        await broadcast(env, subs, n.key, { title: n.title, body: n.body, tag: n.key.split(':').slice(0, 3).join('-'), url: `${APP_URL(env)}#/` });
      }
    }],
  ];
  for (const [name, fn] of tasks) {
    try {
      await fn();
    } catch (e) {
      console.error('cron', name, e);
    }
  }
}

// ───── API ─────
export const pushKey = (env: Env) => json({ publicKey: env.VAPID_PUBLIC });

export async function subscribe(req: Request, env: Env, member: string) {
  const { subscription } = await readJson<{ subscription?: PushSubscriptionJSON }>(req);
  const s = subscription;
  if (!s?.endpoint || !/^https:\/\//.test(s.endpoint) || !s.keys?.p256dh || !s.keys?.auth) throw new HttpError(400, '구독 정보가 잘못됐어요');
  await env.DB.prepare(
    `INSERT INTO push_subs (endpoint, member, p256dh, auth, ua, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(endpoint) DO UPDATE SET member = ?2, p256dh = ?3, auth = ?4, ua = ?5, fail_count = 0`,
  )
    .bind(s.endpoint, member, s.keys.p256dh, s.keys.auth, (req.headers.get('User-Agent') ?? '').slice(0, 200), nowIso())
    .run();
  return json({ ok: true });
}

export async function unsubscribe(req: Request, env: Env) {
  const { endpoint } = await readJson<{ endpoint?: string }>(req);
  if (endpoint) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?1').bind(endpoint).run();
  return json({ ok: true });
}

/** 이 기기(endpoint)로 테스트 알림 */
export async function testPush(req: Request, env: Env, member: string) {
  const { endpoint } = await readJson<{ endpoint?: string }>(req);
  await bumpUsage(env, member, jstDate(), 'push-test', 10);
  const row = await env.DB.prepare('SELECT endpoint, member, p256dh, auth FROM push_subs WHERE endpoint = ?1').bind(endpoint ?? '').first<SubRow>();
  if (!row) throw new HttpError(404, '이 기기는 알림이 꺼져 있어요');
  const ok = await deliver(env, [row], { title: '알림 테스트 ✅', body: '예약 오픈 전날 21시와 직전에 이렇게 알려 드려요', tag: 'test', url: `${APP_URL(env)}#/checklist` });
  if (!ok) throw new HttpError(502, '알림 서버 전송에 실패했어요');
  return json({ ok: true });
}
