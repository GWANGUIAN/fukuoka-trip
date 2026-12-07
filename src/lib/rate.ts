import { useCallback, useEffect, useState } from 'react';
import { useLive } from './live';

/** Worker /rates: 수출입은행 매매기준율(매일) · 관세청 과세환율(주 단위) */
export interface RatesResponse {
  auto: { rate: number; date: string; source: 'exim' | 'customs' } | null;
  customs: { usdKrw: number; jpyKrw: number; from: string } | null;
}

export const DEFAULT_YEN_RATE = 9.3;

export const useRates = () => useLive<RatesResponse>('/rates', 'fk-rates', 6 * 3600_000);

// ───── 기기별 "직접 입력" 값 (없으면 자동) — 여러 화면이 같이 바뀌도록 이벤트로 동기화 ─────

const EVENT = 'fk-override-change';

function readOverride<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function useOverride<T>(key: string) {
  const [value, setValue] = useState<T | null>(() => readOverride<T>(key));
  useEffect(() => {
    const on = () => setValue(readOverride<T>(key));
    window.addEventListener(EVENT, on);
    window.addEventListener('storage', on);
    return () => {
      window.removeEventListener(EVENT, on);
      window.removeEventListener('storage', on);
    };
  }, [key]);
  const set = useCallback(
    (v: T | null) => {
      try {
        if (v == null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set] as const;
}

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

export interface YenRate {
  /** 1엔당 원 */
  rate: number;
  source: 'manual' | 'exim' | 'customs' | 'default';
  /** 화면 표시용 출처 문구 */
  label: string;
  setManual: (r: number | null) => void;
}

/** 엔화 계산기·위스키·번역 공통 환율: 직접 입력(이 기기) > 자동(수출입은행) > 9.3 */
export function useYenRate(): YenRate {
  const [manual, setManual] = useOverride<number>('fk-rate');
  const { data } = useRates();
  const auto = data?.auto;
  if (manual && manual > 1 && manual < 30) return { rate: manual, source: 'manual', label: '직접 입력', setManual };
  if (auto) return { rate: auto.rate, source: auto.source, label: auto.source === 'exim' ? `수출입은행 ${md(auto.date)} 매매기준율` : `관세청 과세환율 ${md(auto.date)}~`, setManual };
  return { rate: DEFAULT_YEN_RATE, source: 'default', label: '기본값', setManual };
}

export const rateDateLabel = md;
