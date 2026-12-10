import { useEffect, useState } from 'react';
import { BadgePercent, Calculator, RotateCcw } from 'lucide-react';
import { useYenRate } from '../lib/rate';

const TAX_FREE_MIN = 5000; // 세전 기준

const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;
const yen = (n: number) => `¥${Math.round(n).toLocaleString('ja-JP')}`;

/** 엔화 → 원화 + 면세 기준 체크 (가격은 소비세 10% 포함가 기준) */
export function YenCalculator() {
  const { rate, source, label, setManual } = useYenRate();
  // 입력 중엔 문자열로 들고 있다가 값이 유효할 때만 저장 (자동 환율이 바뀌면 따라감)
  const [rateText, setRateText] = useState(String(Math.round(rate * 1000) / 10));
  useEffect(() => setRateText(String(Math.round(rate * 1000) / 10)), [rate]);
  const [input, setInput] = useState('');
  const price = Number(input.replace(/[^\d]/g, '')) || 0;
  const preTax = price / 1.1;
  const taxFree = preTax >= TAX_FREE_MIN;

  return (
    <div className="card stack">
      <label className="calc-input">
        <span className="unit">¥</span>
        <input
          inputMode="numeric"
          placeholder="0"
          value={price ? price.toLocaleString('ja-JP') : ''}
          onChange={(e) => setInput(e.target.value)}
          aria-label="엔화 금액"
        />
      </label>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="calc-result">{won(price * rate)}</div>
        <label className="row xs faint">
          100엔 =
          <input
            className="rate-input"
            type="number"
            step="0.1"
            value={rateText}
            onChange={(e) => {
              setRateText(e.target.value);
              const r = Number(e.target.value) / 100;
              if (r > 1 && r < 30) setManual(r);
            }}
            aria-label="환율 (100엔당 원)"
          />
          원
        </label>
      </div>
      {price > 0 && (
        <div className="small muted row" style={{ alignItems: 'flex-start' }}>
          <BadgePercent size={16} style={{ flex: 'none', marginTop: 2, color: taxFree ? 'var(--st-confirmed)' : 'var(--text-3)' }} />
          <span>
            세전 {yen(preTax)} ·{' '}
            {taxFree ? (
              <b style={{ color: 'var(--st-confirmed)' }}>면세 가능 — 약 {yen(price - preTax)} ({won((price - preTax) * rate)}) 절약</b>
            ) : (
              <>면세까지 세전 {yen(TAX_FREE_MIN - preTax)} 더</>
            )}
          </span>
        </div>
      )}
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        {[1000, 5500, 10000, 30000].map((v) => (
          <button key={v} className="btn" onClick={() => setInput(String(price + v))}>+{yen(v)}</button>
        ))}
        {price > 0 && (
          <button className="btn" onClick={() => setInput('')}><RotateCcw size={14} /> 지우기</button>
        )}
      </div>
      <div className="xs faint row" style={{ flexWrap: 'wrap', gap: 6 }}>
        <Calculator size={12} />
        <span>환율: <b style={{ color: source === 'manual' ? 'var(--st-pending)' : undefined }}>{label}</b></span>
        {source === 'manual' && (
          <button className="rate-reset" onClick={() => setManual(null)}><RotateCcw size={11} /> 자동 환율로</button>
        )}
      </div>
      <div className="xs faint">환율은 직접 고칠 수 있어요(이 기기에 저장) · 면세는 같은 날 같은 매장 합산 기준</div>
    </div>
  );
}
