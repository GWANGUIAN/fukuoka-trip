import { HttpError, getSetting, json, kst, memo, putSetting, type Env } from './http';

/**
 * 인천국제공항공사 (공공데이터포털, DATA_GO_KR_KEY)
 * - 여객편 운항현황(다국어): 당일 편만 조회됨
 * - 승객예고-출·입국장별: 오늘/내일 시간대별 예상 인원
 */
const BASE = 'https://apis.data.go.kr/B551177';

export interface NotifyFlight {
  code: string;
  date: string;
  direction: string;
  depTime: string;
  depAirport: string;
  arrTime: string;
  arrAirport: string;
}

export interface FlightLive {
  available: true;
  flightId: string;
  /** 예정 HH:MM */
  scheduled: string | null;
  /** 변경 HH:MM (예정과 같으면 null) */
  estimated: string | null;
  delayMin: number;
  /** 출발·결항·지연·탑승중·탑승마감 … (없으면 null) */
  remark: string | null;
  gate: string | null;
  checkin: string | null;
  terminal: string | null;
  carousel: string | null;
  exit: string | null;
  checkedAt: string;
}

export interface CrowdHour {
  hour: number;
  /** T2 출국장 합계 예상 인원 */
  t2: number;
}

const ymd = (t: number) => kst(t).toISOString().slice(0, 10);

async function call(env: Env, path: string, params: Record<string, string>) {
  if (!env.DATA_GO_KR_KEY) throw new HttpError(503, '공항 정보 키가 아직 없어요');
  const q = new URLSearchParams({ serviceKey: env.DATA_GO_KR_KEY, type: 'json', numOfRows: '50', pageNo: '1', ...params });
  const res = await fetch(`${BASE}/${path}?${q}`);
  const text = await res.text();
  let body: { response?: { header?: { resultCode?: string; resultMsg?: string }; body?: { items?: unknown } } };
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`airport ${path} ${res.status}: ${text.slice(0, 200)}`);
  }
  const code = body.response?.header?.resultCode;
  if (code && code !== '00') throw new Error(`airport ${path} ${code} ${body.response?.header?.resultMsg}`);
  const items = body.response?.body?.items as unknown;
  if (Array.isArray(items)) return items as Record<string, unknown>[];
  const inner = (items as { item?: unknown } | undefined)?.item;
  if (Array.isArray(inner)) return inner as Record<string, unknown>[];
  return inner ? [inner as Record<string, unknown>] : [];
}

const str = (v: unknown) => (v == null || v === '' ? null : String(v).trim() || null);
/** "0655" 또는 "202701220655" → "06:55" */
const hm = (v: unknown) => {
  const s = String(v ?? '').replace(/\D/g, '').slice(-4);
  return s.length === 4 ? `${s.slice(0, 2)}:${s.slice(2)}` : null;
};
/** 하루 중 분 (자정 넘김은 지연 계산에서 보정) */
const minutes = (v: unknown) => {
  const t = hm(v);
  return t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : null;
};
const TERMINALS: Record<string, string> = { P01: 'T1', P02: '탑승동', P03: 'T2' };

/** 당일 편 실시간 상태. dir: 인천 출발(dep) / 인천 도착(arr) */
export async function flightLive(env: Env, flightId: string, dir: 'dep' | 'arr'): Promise<FlightLive | null> {
  const op = dir === 'dep' ? 'StatusOfPassengerFlightsOdp/getPassengerDeparturesOdp' : 'StatusOfPassengerFlightsOdp/getPassengerArrivalsOdp';
  const items = await call(env, op, { flight_id: flightId, lang: 'K' });
  const it = items.find((i) => String(i.flightId ?? '').toUpperCase() === flightId.toUpperCase()) ?? items[0];
  if (!it) return null;
  const sMin = minutes(it.scheduleDateTime);
  const eMin = minutes(it.estimatedDateTime);
  let delayMin = sMin != null && eMin != null ? eMin - sMin : 0;
  if (delayMin < -720) delayMin += 1440; // 자정 넘겨 지연
  return {
    available: true,
    flightId,
    scheduled: hm(it.scheduleDateTime),
    estimated: delayMin !== 0 ? hm(it.estimatedDateTime) : null,
    delayMin,
    remark: str(it.remark),
    gate: str(it.gatenumber),
    checkin: str(it.chkinrange),
    terminal: TERMINALS[String(it.terminalId ?? '')] ?? str(it.terminalId),
    carousel: str(it.carousel),
    exit: str(it.exitnumber),
    checkedAt: new Date().toISOString(),
  };
}

/** T2 출국장 시간대별 예상 인원. selectdate 0=오늘, 1=내일 */
export async function departureCrowd(env: Env, selectdate: 0 | 1): Promise<CrowdHour[]> {
  const items = await call(env, 'passgrAnncmt/getPassgrAnncmt', { selectdate: String(selectdate) });
  const out: CrowdHour[] = [];
  for (const i of items) {
    const hour = Number(String(i.atime ?? '').slice(0, 2));
    if (!Number.isFinite(hour) || String(i.atime ?? '').includes('합계')) continue;
    // 필드: t2dg1·t2dg2 = T2 출국장 1·2, t2dgsum2 = T2 출국장 합계 (t1dg*·t2eg* 는 T1 출국장·입국장)
    const sum = Number(i.t2dgsum2);
    const t2 = Number.isFinite(sum) ? sum : Number(i.t2dg1 ?? 0) + Number(i.t2dg2 ?? 0);
    out.push({ hour, t2: Math.round(t2) });
  }
  return out.sort((a, b) => a.hour - b.hour);
}

// ───── 공개 API ─────

/** GET /live/flight?id=LJ421&date=2027-01-22&dir=dep */
export async function getFlight(req: Request, env: Env, now = Date.now()) {
  const u = new URL(req.url);
  const id = (u.searchParams.get('id') ?? '').toUpperCase();
  const date = u.searchParams.get('date') ?? '';
  const dir = u.searchParams.get('dir') === 'arr' ? 'arr' : 'dep';
  if (!/^[A-Z0-9]{3,8}$/.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, '잘못된 요청');
  if (!env.DATA_GO_KR_KEY) return json({ available: false, reason: 'nokey' });
  if (date !== ymd(now)) return json({ available: false, reason: 'notToday' }, 200, { 'Cache-Control': 'public, max-age=600' });
  const live = await memo(`fl:${dir}:${id}`, 3 * 60_000, () => flightLive(env, id, dir));
  return json(live ?? { available: false, reason: 'notFound' }, 200, { 'Cache-Control': 'public, max-age=120' });
}

/** GET /live/crowd?date=2027-01-22 */
export async function getCrowd(req: Request, env: Env, now = Date.now()) {
  const date = new URL(req.url).searchParams.get('date') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, '잘못된 요청');
  if (!env.DATA_GO_KR_KEY) return json({ available: false, reason: 'nokey' });
  const sel = date === ymd(now) ? 0 : date === ymd(now + 86400_000) ? 1 : null;
  if (sel == null) return json({ available: false, reason: 'notYet' }, 200, { 'Cache-Control': 'public, max-age=600' });
  const hours = await memo(`crowd:${date}`, 30 * 60_000, () => departureCrowd(env, sel));
  return json({ available: true, date, hours, checkedAt: new Date().toISOString() }, 200, { 'Cache-Control': 'public, max-age=600' });
}

// ───── cron: 탑승구·지연·결항 바뀌면 알림 ─────

interface FlightState {
  gate: string | null;
  remark: string | null;
  /** 마지막으로 알린 지연(분) */
  notifiedDelay: number;
}

export interface FlightNotice {
  key: string;
  title: string;
  body: string;
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** 인천 출발편 당일 03:00 ~ 출발 30분 뒤까지 상태를 보고, 바뀐 것만 알림으로 돌려준다 */
export async function flightNotices(env: Env, flights: NotifyFlight[], now = Date.now()): Promise<FlightNotice[]> {
  if (!env.DATA_GO_KR_KEY) return [];
  const t = kst(now);
  const today = ymd(now);
  const nowMin = t.getUTCHours() * 60 + t.getUTCMinutes();
  const out: FlightNotice[] = [];
  for (const f of flights) {
    if (f.date !== today || !f.depAirport.includes('인천')) continue;
    if (nowMin < 3 * 60 || nowMin > toMin(f.depTime) + 30) continue;
    const live = await flightLive(env, f.code, 'dep');
    if (!live) continue;
    const sk = `flight:${f.code}:${f.date}`;
    const prev = (await getSetting<FlightState>(env, sk)) ?? { gate: null, remark: null, notifiedDelay: 0 };
    let notifiedDelay = prev.notifiedDelay ?? 0;
    const base = `fl:${f.code}:${f.date}`;
    if (live.gate && live.gate !== prev.gate) {
      out.push({ key: `${base}:gate:${live.gate}`, title: `✈️ ${f.code} 탑승구 ${live.gate}번`, body: prev.gate ? `탑승구가 ${prev.gate}번 → ${live.gate}번으로 바뀌었어요` : `${live.terminal ?? ''} 체크인 ${live.checkin ?? '-'} · 출발 ${live.estimated ?? live.scheduled ?? f.depTime}`.trim() });
    }
    if (live.remark && live.remark !== prev.remark && /결항|지연|탑승/.test(live.remark)) {
      out.push({ key: `${base}:remark:${live.remark}`, title: `✈️ ${f.code} ${live.remark}`, body: live.remark.includes('결항') ? '항공사 안내를 확인하세요' : `탑승구 ${live.gate ?? '-'} · 출발 ${live.estimated ?? live.scheduled ?? f.depTime}` });
    }
    if (live.delayMin >= 15 && Math.abs(live.delayMin - notifiedDelay) >= 15) {
      notifiedDelay = live.delayMin;
      out.push({ key: `${base}:delay:${live.estimated}`, title: `✈️ ${f.code} ${live.delayMin}분 지연`, body: `출발 ${live.scheduled} → ${live.estimated}` });
    }
    await putSetting(env, sk, { gate: live.gate, remark: live.remark, notifiedDelay } satisfies FlightState);
  }
  return out;
}
