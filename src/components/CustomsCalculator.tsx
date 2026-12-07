import { Plus, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { useLocalStorage } from '../lib/storage';
import { rateDateLabel, useOverride, useRates } from '../lib/rate';

/**
 * 귀국 시 입국 관세 계산기 (조수빈 님 공유 '미니의 일본 관세 계산기' 산식 이식)
 * - 면세 한도 800달러는 세율 높은 항목부터 차감, 초과분에만 과세
 * - 가방·시계(약 192만 원)·귀금속(약 481만 원) 초과 개당 금액은 고급품 간이세율(초과분 45%)
 * - 자진신고 30% 경감(최대 20만 원), 미신고 적발 시 40% 가산세, 택스리펀드 10% 가정
 * - 주류·담배·향수는 별도 면세 → 여기엔 넣지 않음
 */
const FREE_USD = 800;
const CUT_RATE = 0.3;
const CUT_CAP = 200000;
const PENALTY = 0.4;
const LUX_RATE = 0.45;
const REFUND_RATE = 0.1;
const DISCOUNTS = [0, 5, 10, 15, 20];

type Cat = { id: string; name: string; rate: number; luxBase?: number; luxMan?: number };
const CATS: Cat[] = [
  { id: 'cloth', name: '의류', rate: 25 },
  { id: 'bag', name: '가방', rate: 20, luxBase: 1923000, luxMan: 192 },
  { id: 'watch', name: '시계', rate: 20, luxBase: 1923000, luxMan: 192 },
  { id: 'jewel', name: '귀금속·보석', rate: 20, luxBase: 4808000, luxMan: 481 },
  { id: 'sun', name: '선글라스', rate: 20 },
  { id: 'misc', name: '잡화', rate: 20 },
  { id: 'etc', name: '기타', rate: 20 },
];
const catOf = (id: string) => CATS.find((c) => c.id === id) ?? CATS[CATS.length - 1];

type Item = { id: number; name: string; cat: string; rate: string; yen: string; disc: number };
type Rates = { jpy: number; krw: number }; // 1달러 = jpy엔 / krw원
const DEFAULT_RATES: Rates = { jpy: 158, krw: 1342 }; // 관세청 값이 없을 때 참고값 (2026.11 3주차)

const num = (s: string) => {
  const n = parseFloat(s.replace(/,/g, ''));
  return isFinite(n) && n >= 0 ? n : NaN;
};
const won = (n: number) => `${(Math.round(n / 10) * 10).toLocaleString('ko-KR')}원`;
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const yen = (n: number) => `¥${Math.round(n).toLocaleString('ja-JP')}`;

type Row = Item & { label: string; rateN: number; yenNet: number; usd: number; krwPrice: number; lux: boolean; tax: number; duty: number };

function calc(items: Item[], r: Rates) {
  const rows: Row[] = items
    .map((it, idx) => {
      const y = num(it.yen);
      const rateN = num(it.rate);
      if (!(y > 0) || !isFinite(rateN)) return null;
      const c = catOf(it.cat);
      const yenNet = Math.round(y * (1 - it.disc / 100));
      const u = yenNet / r.jpy;
      return {
        ...it, label: it.name.trim() || `구매처 ${idx + 1}`, rateN, yenNet, usd: u,
        krwPrice: Math.round(u * r.krw), lux: !!c.luxBase && u * r.krw > c.luxBase, tax: 0, duty: 0,
      };
    })
    .filter((x): x is Row => x !== null);

  // 세율 높은 항목부터 면세 한도 차감
  const key = (x: Row) => (x.lux ? Math.max(x.rateN, LUX_RATE * 100) : x.rateN);
  let remaining = FREE_USD;
  [...rows].sort((a, b) => key(b) - key(a)).forEach((x) => {
    const ded = Math.min(x.usd, remaining);
    remaining -= ded;
    x.tax = x.usd - ded;
    const tk = x.tax * r.krw;
    const base = catOf(x.cat).luxBase ?? 0;
    x.duty = x.lux && tk > base
      ? Math.floor((base * x.rateN) / 100 + (tk - base) * LUX_RATE)
      : Math.floor((tk * x.rateN) / 100);
  });

  const yenSum = rows.reduce((s, x) => s + x.yenNet, 0);
  const usdSum = rows.reduce((s, x) => s + x.usd, 0);
  const over = rows.reduce((s, x) => s + x.tax, 0);
  const goodsKrw = Math.round(usdSum * r.krw);
  const taxable = over > 1e-6;
  const duty = taxable ? rows.reduce((s, x) => s + x.duty, 0) : 0;
  const cut = Math.min(Math.floor(duty * CUT_RATE), CUT_CAP);
  const pay = duty - cut;
  const refund = goodsKrw * REFUND_RATE;
  return {
    rows, yenSum, usdSum, goodsKrw, taxable, over: taxable ? over : 0, left: FREE_USD - usdSum,
    duty, pay, penalty: Math.floor(duty * PENALTY), total: goodsKrw + pay, refund, final: goodsKrw + pay - refund,
  };
}

export function CustomsCalculator() {
  const [items, setItems] = useLocalStorage<Item[]>('fk-customs', []);
  // 직접 입력(이 기기) > 관세청 과세환율(주 단위, Worker) > 참고값
  const [manual, setManual] = useOverride<Rates>('fk-usd-rates');
  const { data } = useRates();
  const c = data?.customs;
  const official: Rates | null = c ? { jpy: Math.round((c.usdKrw / (c.jpyKrw / 100)) * 100) / 100, krw: Math.round(c.usdKrw) } : null;
  const rates = manual ?? official ?? DEFAULT_RATES;
  const setRates = (r: Rates) => setManual(r);
  const rateLabel = manual ? '직접 입력' : c ? `관세청 과세환율 ${rateDateLabel(c.from)}~ 적용` : '참고값 (관세청 환율 불러오기 전)';

  const update = (id: number, patch: Partial<Item>) =>
    setItems(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const add = () =>
    setItems([...items, { id: Date.now(), name: '', cat: 'misc', rate: '20', yen: '', disc: 0 }]);

  const res = rates.jpy > 0 && rates.krw > 0 ? calc(items, rates) : null;
  const has = res && res.rows.length > 0;

  return (
    <div className="card stack">
      <div className="row xs faint" style={{ gap: 6, flexWrap: 'wrap' }}>
        1달러 =
        <input className="rate-input" type="number" step="0.01" value={rates.jpy}
          onChange={(e) => setRates({ ...rates, jpy: Number(e.target.value) })} aria-label="엔/달러 환율" />
        엔 ·
        <input className="rate-input" type="number" step="1" value={rates.krw}
          onChange={(e) => setRates({ ...rates, krw: Number(e.target.value) })} aria-label="원/달러 환율" />
        원
      </div>
      <div className="row xs faint" style={{ gap: 6, flexWrap: 'wrap', marginTop: -6 }}>
        환율: <b style={{ color: manual ? 'var(--st-pending)' : undefined }}>{rateLabel}</b>
        {manual && (
          <button className="rate-reset" onClick={() => setManual(null)}><RotateCcw size={11} /> {c ? '관세청 환율로' : '기본값으로'}</button>
        )}
      </div>

      {items.map((it, i) => {
        const row = res?.rows.find((x) => x.id === it.id);
        const c = catOf(it.cat);
        return (
          <div key={it.id} className="customs-item">
            <div className="row" style={{ gap: 6 }}>
              <input className="field" placeholder={`구매처 ${i + 1} (예: 돈키호테)`} value={it.name}
                onChange={(e) => update(it.id, { name: e.target.value })} aria-label="구매처" />
              <button className="icon-btn" onClick={() => setItems(items.filter((x) => x.id !== it.id))} aria-label="삭제">
                <X size={15} />
              </button>
            </div>
            <div className="customs-grid">
              <select className="field" value={it.cat} aria-label="항목"
                onChange={(e) => update(it.id, { cat: e.target.value, rate: String(catOf(e.target.value).rate) })}>
                {CATS.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
              <label className="field customs-suffix">
                <input inputMode="decimal" value={it.rate} onChange={(e) => update(it.id, { rate: e.target.value })} aria-label="세율" />%
              </label>
              <label className="field customs-suffix">
                ¥<input inputMode="numeric" placeholder="결제금액"
                  value={it.yen ? Number(it.yen).toLocaleString('ja-JP') : ''}
                  onChange={(e) => update(it.id, { yen: e.target.value.replace(/\D/g, '') })} aria-label="금액(엔)" />
              </label>
              <select className="field" value={it.disc} aria-label="할인"
                onChange={(e) => update(it.id, { disc: Number(e.target.value) })}>
                {DISCOUNTS.map((d) => <option key={d} value={d}>{d ? `${d}% 할인` : '할인 없음'}</option>)}
              </select>
            </div>
            {row?.lux && (
              <div className="xs faint">개당 약 {Math.round(row.krwPrice / 10000).toLocaleString('ko-KR')}만 원 → 고급품 기준(약 {c.luxMan}만 원 초과분 45%)</div>
            )}
          </div>
        );
      })}

      <button className="btn big" onClick={add}><Plus size={15} /> 구매처 추가</button>

      {has && res && (
        <div className="stack" style={{ gap: 10 }}>
          <div className="small row" style={{ alignItems: 'flex-start' }}>
            <ShieldCheck size={16} style={{ flex: 'none', marginTop: 2, color: res.taxable ? 'var(--st-pending)' : 'var(--st-confirmed)' }} />
            <span>
              쇼핑 총액 <b>{usd(res.usdSum)}</b> ({yen(res.yenSum)}) ·{' '}
              {res.taxable
                ? <b style={{ color: 'var(--st-pending)' }}>면세 한도 {usd(res.over)} 초과 → 자진신고</b>
                : <b style={{ color: 'var(--st-confirmed)' }}>면세 — {usd(res.left)} 더 사도 OK</b>}
            </span>
          </div>
          <dl className="kv-grid customs-kv">
            {res.rows.map((x) => (
              <div key={x.id}>
                <dt>{x.label}</dt>
                <dd>
                  {x.tax > 1e-6 ? `${usd(x.tax)} 과세 · ${won(x.duty)}` : '면세'}
                  <span className="faint"> · {catOf(x.cat).name} {x.lux ? '고급품' : `${x.rateN}%`} · {usd(x.usd)}</span>
                </dd>
              </div>
            ))}
          </dl>
          <dl className="kv-grid customs-kv">
            {res.taxable && (
              <>
                <div><dt>관세 합계</dt><dd>{won(res.duty)}</dd></div>
                <div><dt>자진신고 시</dt><dd><b>{won(res.pay)}</b> <span className="faint">(30% 경감, 최대 20만 원)</span></dd></div>
                <div><dt>미신고 적발</dt><dd>{won(res.duty + res.penalty)} <span className="faint">(가산세 40%)</span></dd></div>
              </>
            )}
            <div><dt>쇼핑+관세</dt><dd>{won(res.total)}</dd></div>
            <div><dt>택스리펀드</dt><dd>- {won(res.refund)} <span className="faint">(10% 가정)</span></dd></div>
            <div><dt>최종 지불</dt><dd><b>{won(res.final)}</b></dd></div>
          </dl>
        </div>
      )}

      <div className="xs faint">
        면세 한도 800달러(국내외 면세점 포함)는 세율 높은 항목부터 차감 · 가방·시계·귀금속은 1개씩 따로 입력 ·
        주류(2L·400달러)·담배 200개비·향수 100ml는 별도 면세라 제외 · 세관이 택스프리 환급 전 금액으로 볼 수 있어 결제금액 그대로 입력 ·
        참고용 계산이며 정확한 세액은 관세청 확인. 산식 출처:{' '}
        <a href="https://shimmering-parfait-fcae49.netlify.app/" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>미니의 일본 관세 계산기</a>
      </div>
    </div>
  );
}
