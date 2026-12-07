import { getSetting, json, kst, memo, putSetting, type Env } from './http';

/** 원/엔(1엔당 원). 수출입은행 매매기준율 또는 관세청 과세환율 */
export interface AutoRate {
  rate: number;
  /** 고시일 YYYY-MM-DD */
  date: string;
  source: 'exim' | 'customs';
}

/** 관세청 과세환율(수입, 주 단위) */
export interface CustomsRate {
  /** 1달러당 원 */
  usdKrw: number;
  /** 100엔당 원 */
  jpyKrw: number;
  /** 적용 시작일 YYYY-MM-DD */
  from: string;
}

const ymd = (t: number) => kst(t).toISOString().slice(0, 10);
const num = (s: unknown) => Number(String(s ?? '').replace(/,/g, ''));

/** 수출입은행 현재환율 — JPY(100) 매매기준율. 영업일 11시 전후 고시, 그 전·휴일엔 빈 배열 */
async function fetchExim(env: Env, now: number): Promise<AutoRate | null> {
  if (!env.EXIM_KEY) return null;
  const q = new URLSearchParams({ authkey: env.EXIM_KEY, searchdate: ymd(now).replace(/-/g, ''), data: 'AP01' });
  const res = await fetch(`https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON?${q}`);
  if (!res.ok) throw new Error(`exim ${res.status}`);
  const list = (await res.json()) as { result: number; cur_unit: string | null; deal_bas_r: string | null }[];
  const jpy = list.find((r) => r.cur_unit === 'JPY(100)');
  if (!jpy) return null;
  if (jpy.result !== 1) throw new Error(`exim result ${jpy.result}`);
  const per100 = num(jpy.deal_bas_r);
  if (!(per100 > 100 && per100 < 3000)) throw new Error(`exim rate ${jpy.deal_bas_r}`);
  return { rate: Math.round(per100 * 10) / 1000, date: ymd(now), source: 'exim' };
}

/** XML <item> 들을 태그→값 객체로 (관세청 응답은 XML) */
function xmlItems(xml: string): Record<string, string>[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) =>
    Object.fromEntries([...m[1].matchAll(/<(\w+)>([^<]*)<\/\1>/g)].map((t) => [t[1], t[2].trim()])),
  );
}

/** 관세청 관세환율(수입). 조회일이 속한 주의 환율 */
async function fetchCustoms(env: Env, now: number): Promise<CustomsRate | null> {
  if (!env.DATA_GO_KR_KEY) return null;
  const q = new URLSearchParams({ serviceKey: env.DATA_GO_KR_KEY, aplyBgnDt: ymd(now).replace(/-/g, ''), weekFxrtTpcd: '2' });
  const res = await fetch(`https://apis.data.go.kr/1220000/retrieveTrifFxrtInfo/getRetrieveTrifFxrtInfo?${q}`);
  if (!res.ok) throw new Error(`customs ${res.status}`);
  const text = await res.text();
  const items = xmlItems(text);
  if (items.length === 0) throw new Error(`customs empty: ${text.slice(0, 200)}`);
  const find = (cur: string) => items.find((i) => i.currSgn === cur || Object.values(i).includes(cur));
  const usd = find('USD');
  const jpy = find('JPY');
  const usdKrw = num(usd?.fxrt);
  let jpyKrw = num(jpy?.fxrt);
  if (jpyKrw > 0 && jpyKrw < 50) jpyKrw = Math.round(jpyKrw * 10000) / 100; // 1엔 단위(8.2917)로 오므로 100엔 단위로
  if (!(usdKrw > 500 && usdKrw < 5000) || !(jpyKrw > 100 && jpyKrw < 3000)) throw new Error(`customs rate ${usd?.fxrt} ${jpy?.fxrt}`);
  const d = (jpy?.aplyBgnDt || usd?.aplyBgnDt || '').replace(/\D/g, '');
  const from = d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : ymd(now);
  return { usdKrw, jpyKrw, from };
}

/** 이번 주(일~토) 일요일 YYYY-MM-DD */
const weekStart = (now: number) => {
  const d = kst(now);
  return ymd(now - d.getUTCDay() * 86400_000);
};

/**
 * cron에서 호출. 정시 첫 cron(분 < 5)에만 시도해서 하루 호출 수를 아낀다.
 * 수출입은행: 그날 값이 없고 11시 이후 / 관세청: 이번 주 값이 없을 때.
 */
export async function refreshRates(env: Env, now = Date.now()) {
  const t = kst(now);
  if (t.getUTCMinutes() >= 5) return;
  const auto = await getSetting<AutoRate>(env, 'rate_auto');
  const customs = await getSetting<CustomsRate>(env, 'customs_rate');

  let newCustoms: CustomsRate | null = null;
  if (!customs || customs.from < weekStart(now)) {
    try {
      newCustoms = await fetchCustoms(env, now);
      if (newCustoms) await putSetting(env, 'customs_rate', newCustoms);
    } catch (e) {
      console.error('customs rate', e);
    }
  }

  if ((!auto || auto.date !== ymd(now) || auto.source !== 'exim') && t.getUTCHours() >= 11) {
    try {
      const r = await fetchExim(env, now);
      if (r) await putSetting(env, 'rate_auto', r);
    } catch (e) {
      console.error('exim rate', e);
    }
  }

  // 수출입은행 값이 아예 없으면 관세청 환율로 대신
  const c = newCustoms ?? customs;
  if (!auto && c && !(await getSetting<AutoRate>(env, 'rate_auto'))) {
    await putSetting(env, 'rate_auto', { rate: Math.round(c.jpyKrw) / 100, date: c.from, source: 'customs' } satisfies AutoRate);
  }
}

export interface WalletRate {
  rate: number;
  source: 'manual' | 'auto' | 'default';
  date?: string;
}

/** 지갑 환율: 직접 설정 > 자동 > 기존 값/9.3 */
export async function walletRate(env: Env): Promise<WalletRate> {
  const manual = await getSetting<number | string>(env, 'rate_manual');
  const stored = num(await getSetting<number | string>(env, 'rate'));
  if (String(manual) === '1' && stored > 0) return { rate: stored, source: 'manual' };
  const auto = await getSetting<AutoRate>(env, 'rate_auto');
  if (auto?.rate) return { rate: auto.rate, source: 'auto', date: auto.date };
  return { rate: stored > 0 ? stored : 9.3, source: 'default' };
}

/** GET /rates (공개) */
export async function getRates(env: Env) {
  const data = await memo('rates', 10 * 60_000, async () => ({
    auto: await getSetting<AutoRate>(env, 'rate_auto'),
    customs: await getSetting<CustomsRate>(env, 'customs_rate'),
  }));
  return json(data, 200, { 'Cache-Control': 'public, max-age=600' });
}
