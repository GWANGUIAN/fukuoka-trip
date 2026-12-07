import { memo } from './http';

/**
 * 일본 기상청(JMA) 방재 JSON — 키 없음, 공식 API 아님.
 * 2026-05-29 새 방재기상정보 체계 이후 경보는 r8 경로만 갱신된다 (예전 warning/data/warning/… 은 5/28에서 멈춤).
 */
const WARNING_URL = 'https://www.jma.go.jp/bosai/warning/data/r8/400000.json'; // 후쿠오카현
const QUAKE_URL = 'https://www.jma.go.jp/bosai/quake/data/list.json';
export const CITY_CODE = '4013000'; // 후쿠오카시
const PREF_CODE = '40'; // 진도 정보의 후쿠오카현

export type Severity = 'special' | 'danger' | 'warning' | 'advisory';

/** 코드 → [한국어, 일본어, 심각도] */
const KINDS: Record<string, [string, string, Severity]> = {
  '33': ['레벨5 호우 특별경보', 'レベル５大雨特別警報', 'special'],
  '39': ['레벨5 토사재해 특별경보', 'レベル５土砂災害特別警報', 'special'],
  '38': ['레벨5 해일 특별경보', 'レベル５高潮特別警報', 'special'],
  '35': ['폭풍 특별경보', '暴風特別警報', 'special'],
  '32': ['폭풍설 특별경보', '暴風雪特別警報', 'special'],
  '36': ['대설 특별경보', '大雪特別警報', 'special'],
  '37': ['파랑 특별경보', '波浪特別警報', 'special'],
  '43': ['레벨4 호우 위험경보', 'レベル４大雨危険警報', 'danger'],
  '49': ['레벨4 토사재해 위험경보', 'レベル４土砂災害危険警報', 'danger'],
  '48': ['레벨4 해일 위험경보', 'レベル４高潮危険警報', 'danger'],
  '03': ['레벨3 호우 경보', 'レベル３大雨警報', 'warning'],
  '09': ['레벨3 토사재해 경보', 'レベル３土砂災害警報', 'warning'],
  '08': ['레벨3 해일 경보', 'レベル３高潮警報', 'warning'],
  '05': ['폭풍 경보', '暴風警報', 'warning'],
  '02': ['폭풍설 경보', '暴風雪警報', 'warning'],
  '06': ['대설 경보', '大雪警報', 'warning'],
  '07': ['파랑 경보', '波浪警報', 'warning'],
  '10': ['레벨2 호우 주의보', 'レベル２大雨注意報', 'advisory'],
  '29': ['레벨2 토사재해 주의보', 'レベル２土砂災害注意報', 'advisory'],
  '19': ['레벨2 해일 주의보', 'レベル２高潮注意報', 'advisory'],
  '15': ['강풍 주의보', '強風注意報', 'advisory'],
  '13': ['풍설 주의보', '風雪注意報', 'advisory'],
  '12': ['대설 주의보', '大雪注意報', 'advisory'],
  '16': ['파랑 주의보', '波浪注意報', 'advisory'],
  '14': ['뇌우 주의보', '雷注意報', 'advisory'],
  '17': ['융설 주의보', '融雪注意報', 'advisory'],
  '20': ['짙은 안개 주의보', '濃霧注意報', 'advisory'],
  '21': ['건조 주의보', '乾燥注意報', 'advisory'],
  '22': ['눈사태 주의보', 'なだれ注意報', 'advisory'],
  '23': ['저온 주의보', '低温注意報', 'advisory'],
  '24': ['서리 주의보', '霜注意報', 'advisory'],
  '25': ['착빙 주의보', '着氷注意報', 'advisory'],
  '26': ['착설 주의보', '着雪注意報', 'advisory'],
};

const SEV_RANK: Record<Severity, number> = { special: 4, danger: 3, warning: 2, advisory: 1 };

export interface WeatherWarning {
  code: string;
  label: string;
  labelJa: string;
  severity: Severity;
  /** 발표 / 계속 */
  status: string;
  issuedAt: string;
}

export interface Quake {
  id: string;
  at: string;
  place: string;
  mag: number | null;
  /** 후쿠오카현 최대 진도 ("1"…"4","5-","5+","6-","6+","7") */
  intensity: string;
  /** 전체 최대 진도 */
  maxIntensity: string;
}

export interface WeatherAlerts {
  warnings: WeatherWarning[];
  quakes: Quake[];
  /** 경보 파일에서 가장 최근 발표 시각 */
  reportDatetime: string | null;
  checkedAt: string;
  /** 경보 데이터를 못 읽음 */
  error?: boolean;
}

interface R8Report {
  reportDatetime: string;
  warning?: { class20Items?: { areaCode: string; kinds: { code?: string; status: string }[] }[] };
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'User-Agent': 'fukuoka-trip-app' }, cf: { cacheTtl: 60 } } as RequestInit);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

/** 후쿠오카시에 지금 발표 중(발표·계속)인 특보. 여러 보고(종류별)를 합친다 */
export async function fetchWarnings(): Promise<{ warnings: WeatherWarning[]; reportDatetime: string | null }> {
  const reports = await fetchJson<R8Report[]>(WARNING_URL);
  // 같은 종류가 여러 보고에 나오면 가장 최근 보고의 상태를 따른다 (나중에 解除되면 빠짐)
  const latestByCode = new Map<string, { status: string; at: string }>();
  let latest: string | null = null;
  for (const r of Array.isArray(reports) ? reports : []) {
    if (!latest || r.reportDatetime > latest) latest = r.reportDatetime;
    const item = r.warning?.class20Items?.find((i) => i.areaCode === CITY_CODE);
    for (const k of item?.kinds ?? []) {
      if (!k.code) continue;
      const prev = latestByCode.get(k.code);
      if (!prev || r.reportDatetime >= prev.at) latestByCode.set(k.code, { status: k.status, at: r.reportDatetime });
    }
  }
  const byCode = new Map<string, WeatherWarning>();
  for (const [code, { status, at }] of latestByCode) {
    if (status !== '発表' && status !== '継続') continue;
    const def = KINDS[code];
    if (!def) continue; // 모르는 코드는 무시 (확인 필요)
    byCode.set(code, { code, label: def[0], labelJa: def[1], severity: def[2], status: status === '発表' ? '발표' : '계속', issuedAt: at });
  }
  const warnings = [...byCode.values()].sort((a, b) => SEV_RANK[b.severity] - SEV_RANK[a.severity]);
  return { warnings, reportDatetime: latest };
}

const INT_RANK = ['1', '2', '3', '4', '5-', '5+', '6-', '6+', '7'];
export const intensityRank = (s: string) => INT_RANK.indexOf(s) + 1;

interface QuakeItem {
  eid: string;
  at: string;
  anm: string;
  mag: string;
  maxi: string;
  ttl: string;
  int?: { code: string; maxi: string }[];
}

/** 최근 7일, 후쿠오카현에서 진도 1 이상 관측된 지진 (최신순) */
export async function fetchQuakes(now = Date.now()): Promise<Quake[]> {
  const list = await fetchJson<QuakeItem[]>(QUAKE_URL);
  const since = now - 7 * 86400_000;
  const seen = new Set<string>();
  const out: Quake[] = [];
  for (const q of list) {
    if (seen.has(q.eid)) continue; // 같은 지진의 이전 보고는 건너뜀 (목록은 최신순)
    const pref = q.int?.find((i) => i.code === PREF_CODE);
    if (!pref) continue;
    seen.add(q.eid);
    if (new Date(q.at).getTime() < since) continue;
    const mag = Number(q.mag);
    out.push({ id: q.eid, at: q.at, place: q.anm || '', mag: Number.isFinite(mag) && q.mag !== '' ? mag : null, intensity: pref.maxi, maxIntensity: q.maxi });
  }
  return out.slice(0, 10);
}

/** 특보 + 지진 (5분 메모) */
export function weatherAlerts(now = Date.now()): Promise<WeatherAlerts> {
  return memo('jma', 5 * 60_000, async () => {
    const [w, q] = await Promise.allSettled([fetchWarnings(), fetchQuakes(now)]);
    return {
      warnings: w.status === 'fulfilled' ? w.value.warnings : [],
      reportDatetime: w.status === 'fulfilled' ? w.value.reportDatetime : null,
      quakes: q.status === 'fulfilled' ? q.value : [],
      checkedAt: new Date().toISOString(),
      ...(w.status === 'rejected' ? { error: true } : {}),
    };
  });
}

/** 한국어 진도 표기 */
export const intensityLabel = (s: string) => `진도 ${s.replace('-', ' 약').replace('+', ' 강')}`;
