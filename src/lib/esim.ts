import { useCallback, useEffect, useState } from 'react';
import { isEsimCode, type Esim } from '../../worker/src/esimRules';
import { trip } from '../data/trip';
import { apiFetch } from './api';
import { formatDate, parseDate } from './date';
import { isIOS } from './push';

export type { Esim };
export type EsimOs = 'ios' | 'android';

// 공항에서 인터넷이 안 될 수 있어 내 eSIM 정보는 기기에 사본을 둔다 (로그아웃 시 api.ts에서 삭제)
const CACHE = 'fk-esim';
const HOUR = 3600_000;

function readCache(member: string): Esim | null | undefined {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) ?? 'null') as { member: string; esim: Esim | null } | null;
    return c?.member === member ? c.esim : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(member: string, esim: Esim | null) {
  try {
    localStorage.setItem(CACHE, JSON.stringify({ member, esim }));
  } catch {
    /* 저장 공간이 없으면 온라인에서만 보인다 */
  }
}

/** 로그인한 본인의 eSIM. esim: undefined = 확인 중, null = 미등록 */
export function useEsim(member: string) {
  const [esim, setEsim] = useState(() => readCache(member));
  const [failed, setFailed] = useState(false);

  const apply = useCallback(
    (value: Esim | null) => {
      writeCache(member, value);
      setEsim(value);
      setFailed(false);
    },
    [member],
  );

  useEffect(() => {
    let alive = true;
    setEsim(readCache(member));
    apiFetch<{ esim: Esim | null }>('/esim/me')
      .then((r) => alive && apply(r.esim))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [member, apply]);

  const save = async (next: Esim) => apply((await apiFetch<{ esim: Esim | null }>('/esim/me', { method: 'PUT', body: JSON.stringify(next) })).esim);
  const remove = async () => apply((await apiFetch<{ esim: Esim | null }>('/esim/me', { method: 'DELETE' })).esim);

  return { esim, failed, save, remove };
}

/* ───── 활성화 코드 ───── */

const CODE_IN_TEXT = /(?:LPA:)?(1\$[A-Za-z0-9.:-]+\$[A-Za-z0-9-]*(?:\$[0-9.]*(?:\$1?)?)?)/i;

function findCode(text: string) {
  const code = `LPA:${CODE_IN_TEXT.exec(text)?.[1]}`;
  return isEsimCode(code) ? code : null;
}

function fromBase64(v: string) {
  try {
    return atob(v.replace(/[- ]/g, '+').replace(/_/g, '/'));
  } catch {
    return '';
  }
}

/** 붙여넣은 글·QR 내용·판매처 설치 링크에서 활성화 코드를 찾는다. 없으면 null */
export function parseEsimCode(text: string): string | null {
  const direct = findCode(text);
  if (direct) return direct;
  // 설치 링크는 주소의 값 하나에 코드가 (퍼센트 인코딩 또는 base64로) 들어 있다
  try {
    const url = new URL(/https?:\/\/\S+/.exec(text)?.[0] ?? '');
    for (const v of url.searchParams.values()) {
      const hit = findCode(v) ?? findCode(fromBase64(v));
      if (hit) return hit;
    }
  } catch {
    /* 링크가 아님 */
  }
  return null;
}

/** 수동 입력 화면에 넣는 두 값 */
export function codeParts(code: string) {
  const [, address, activation] = code.split('$');
  return { address, activation };
}

/** 누르면 폰의 eSIM 추가 화면이 열리는 링크 (iOS 17.4+ / Google Play 서비스가 있는 안드로이드) */
export const installUrl = (os: EsimOs, code: string) =>
  `https://esimsetup.${os === 'ios' ? 'apple' : 'android'}.com/esim_qrcode_provisioning?carddata=${code}`;

/** 지금 이 기기. 폰이 아니면 null */
export const deviceOs = (): EsimOs | null => (isIOS() ? 'ios' : /Android/i.test(navigator.userAgent) ? 'android' : null);

/* ───── 사용 기간 ───── */

export const esimHours = (e: Pick<Esim, 'days'>) => e.days * 24;

/** 시작했으면 시작·끝·남은 시간, 아직이면 null */
export function esimPeriod(e: Esim, now: Date) {
  if (!e.startedAt) return null;
  const start = new Date(e.startedAt);
  const total = esimHours(e) * HOUR;
  const end = new Date(start.getTime() + total);
  const left = Math.min(total, Math.max(0, end.getTime() - now.getTime()));
  return { start, end, left, ratio: left / total };
}

/** 도착하자마자 켰을 때 끝나는 시각 */
export function endIfStartedOnArrival(e: Esim) {
  const f = trip.flights[0];
  const start = parseDate(`${f.date}T${f.arrTime}`);
  return { start, end: new Date(start.getTime() + esimHours(e) * HOUR) };
}

/** 남은 시간: "41시간 20분", "20분" */
export function leftLabel(ms: number) {
  const min = Math.ceil(ms / 60_000);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h && `${h}시간`, (m || !h) && `${m}분`].filter(Boolean).join(' ');
}

const two = (n: number) => String(n).padStart(2, '0');

/** Date → datetime-local 입력값 */
export const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;

/** "1/25(월) 08:15" */
export function formatDateTime(d: Date) {
  const [date, time] = toLocalInput(d).split('T');
  return `${formatDate(date)} ${time}`;
}
