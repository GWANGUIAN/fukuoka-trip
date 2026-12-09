// 일정에 없는 추천 여행지. 글은 공식 관광 사이트·위키·여행 블로그를 참고해 재서술.
// 사진: public/spots/<id>/<n>.webp (n = 1부터). 개수는 scripts/fetch-spot-images.mjs 가 src/data/spot-images.json 에 기록.
import imageCounts from './spot-images.json';
import { citySpots } from './spots-city';
import { daytripSpots } from './spots-daytrip';

export type SpotKind = 'landmark' | 'experience' | 'food' | 'shop' | 'nature' | 'culture';
export type SpotRange = 'city' | 'daytrip';
export type SpotSeason = 'winter' | 'night' | 'rain';
export type SpotDuration = 'short' | 'half' | 'full'; // ~1시간 · 반나절 · 하루

export const KIND_LABEL: Record<SpotKind, string> = {
  landmark: '랜드마크',
  nature: '자연·산책',
  culture: '문화·역사',
  experience: '체험',
  food: '먹거리',
  shop: '쇼핑',
};
export const RANGE_LABEL: Record<SpotRange, string> = { city: '시내', daytrip: '근교 당일치기' };
export const SEASON_LABEL: Record<SpotSeason, string> = { winter: '겨울 추천', night: '야경', rain: '비 와도 OK' };
export const DURATION_LABEL: Record<SpotDuration, string> = { short: '~1시간', half: '반나절', full: '하루' };

export interface SpotSection {
  heading: string;
  body: string[];
  /** 이 섹션에 끼워 넣을 사진 번호(1부터) */
  imgs?: number[];
}

export interface Spot {
  id: string;
  name: string;
  nameJa: string;
  kind: SpotKind;
  range: SpotRange;
  area: string;
  summary: string;
  lead: string;
  sections: SpotSection[];
  lat: number;
  lng: number;
  /** 구글맵 검색용 일본어 주소/이름 (없으면 nameJa) */
  query?: string;
  hours?: string;
  price?: string;
  closed?: string;
  access: { how: string; minutes: number };
  duration: SpotDuration;
  durationText: string;
  best: SpotSeason[];
  tags: string[];
  /** 겨울(1월)에 알아둘 점 */
  winterTip?: string;
  sources?: string[];
}

export const spots: Spot[] = [...citySpots, ...daytripSpots];
export const spotMap: Record<string, Spot> = Object.fromEntries(spots.map((s) => [s.id, s]));

export const spotImageCount = (id: string): number => (imageCounts as Record<string, number>)[id] ?? 0;
export const spotImg = (id: string, n: number) => `${import.meta.env.BASE_URL}spots/${id}/${n}.webp`;
