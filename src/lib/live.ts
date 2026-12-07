import { useCallback, useEffect, useState } from 'react';
import { API_URL } from './api';

/**
 * Worker의 공개 실시간 엔드포인트(/live/*, /rates)를 불러와 localStorage에 캐시.
 * 캐시가 ttl 안이면 다시 부르지 않고, 화면으로 돌아오면(visibility) 만료 여부를 다시 확인한다.
 */
export function useLive<T>(path: string | null, cacheKey: string, ttlMs: number) {
  const read = useCallback((): { at: number; data: T } | null => {
    try {
      const raw = localStorage.getItem(cacheKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [cacheKey]);

  const [data, setData] = useState<T | null>(() => read()?.data ?? null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    async (force = false) => {
      if (!API_URL || !path) return;
      const c = read();
      if (!force && c && Date.now() - c.at < ttlMs) {
        setData(c.data);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(API_URL + path);
        if (!res.ok) throw new Error(String(res.status));
        const d = (await res.json()) as T;
        setData(d);
        setFailed(false);
        try {
          localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), data: d }));
        } catch {
          /* ignore */
        }
      } catch {
        setFailed(true); // 오프라인 등: 마지막 캐시 유지
      } finally {
        setLoading(false);
      }
    },
    [path, cacheKey, ttlMs, read],
  );

  useEffect(() => {
    setData(read()?.data ?? null);
    void load();
    const onVis = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [load, read]);

  return { data, loading, failed, reload: () => load(true) };
}

// ───── 기상청 특보·지진 (/live/weather-alerts) ─────

export type Severity = 'special' | 'danger' | 'warning' | 'advisory';

export interface WeatherWarning {
  code: string;
  label: string;
  labelJa: string;
  severity: Severity;
  status: string;
  issuedAt: string;
}

export interface Quake {
  id: string;
  at: string;
  place: string;
  mag: number | null;
  intensity: string;
  maxIntensity: string;
}

export interface WeatherAlerts {
  warnings: WeatherWarning[];
  quakes: Quake[];
  reportDatetime: string | null;
  checkedAt: string;
  error?: boolean;
}

export const useWeatherAlerts = (enabled = true) => useLive<WeatherAlerts>(enabled ? '/live/weather-alerts' : null, 'fk-wx-alerts', 10 * 60_000);

/** 경보 이상(주의보 제외) 하나라도 있으면 */
export const hasWarning = (a: WeatherAlerts | null) => !!a?.warnings.some((w) => w.severity !== 'advisory');

export const intensityLabel = (s: string) => `진도 ${s.replace('-', ' 약').replace('+', ' 강')}`;
