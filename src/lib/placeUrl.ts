import type { Place } from '../data/types';

// import.meta.env를 쓰지 않아 vite.config.ts(캘린더 파일 생성)에서도 불러올 수 있다

/** 구글맵 검색어 */
export function placeQuery(p: Place) {
  if (p.address) return encodeURIComponent(p.address);
  return encodeURIComponent(p.nameJa ? `${p.nameJa} 福岡` : `${p.name} 후쿠오카`);
}

/** 구글맵에서 장소 열기 */
export function placeUrl(p: Place): string {
  return p.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${placeQuery(p)}`;
}
