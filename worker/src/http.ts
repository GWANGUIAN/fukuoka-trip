export interface Env {
  DB: D1Database;
  PHOTOS: R2Bucket;
  ALLOWED_ORIGINS: string;
  MEMBERS: string;
  INVITE_CODE: string;
  TOKEN_SECRET: string;
  /** 항공사 예약번호 (Worker secret) */
  FLIGHT_BOOKING_REFERENCE?: string;
  NOTIFY_SOURCE: string;
  VAPID_PUBLIC: string;
  VAPID_SUBJECT: string;
  VAPID_PRIVATE_JWK: string;
  /** 공공데이터포털 Decoding 키 (인천공항·관세청) — 없으면 해당 기능 비활성 */
  DATA_GO_KR_KEY?: string;
  /** 한국수출입은행 환율 키 */
  EXIM_KEY?: string;
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });

/** 허용 origin이면 그대로 반사 + 프리플라이트 헤더 */
export function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('Origin');
  const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
  const h: Record<string, string> = { Vary: 'Origin' };
  if (origin && allowed.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

export function withCors(res: Response, cors: Record<string, string>): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
  return out;
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, '잘못된 요청 본문');
  }
}

/** 멤버별 비공개 파일의 R2 키: 멤버 이름의 UTF-8 hex (CLI로 넣을 때 한글 인코딩이 깨지지 않게) */
export const memberKey = (dir: string, member: string) =>
  `${dir}/${[...new TextEncoder().encode(member)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;

export const nowIso = () => new Date().toISOString();

/** 일본/한국 기준(UTC+9) 날짜 YYYY-MM-DD */
export const jstDate = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

/** 사용량 카운터 증가 후 한도 초과면 429 */
export async function bumpUsage(env: Env, subject: string, bucket: string, kind: string, limit: number) {
  const row = await env.DB.prepare(
    `INSERT INTO usage (subject, bucket, kind, count) VALUES (?1, ?2, ?3, 1)
     ON CONFLICT(subject, bucket, kind) DO UPDATE SET count = count + 1
     RETURNING count`,
  )
    .bind(subject, bucket, kind)
    .first<{ count: number }>();
  if ((row?.count ?? 0) > limit) throw new HttpError(429, '오늘 사용 한도를 넘었어요');
}

/** KST 기준 Date의 시각 필드를 쓰기 위한 변환 (getUTC* 로 읽는다) */
export const kst = (t = Date.now()) => new Date(t + 9 * 3600_000);

/** 같은 isolate 안 짧은 메모 캐시 (workers.dev에선 Cache API가 동작하지 않음) */
const memoStore = new Map<string, { at: number; value: unknown }>();
export async function memo<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = memoStore.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await fn();
  memoStore.set(key, { at: Date.now(), value });
  return value;
}

export async function getSetting<T>(env: Env, key: string): Promise<T | null> {
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?1').bind(key).first<{ value: string }>();
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return row.value as unknown as T;
  }
}

export async function putSetting(env: Env, key: string, value: unknown) {
  const v = typeof value === 'string' ? value : JSON.stringify(value);
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?2').bind(key, v).run();
}
