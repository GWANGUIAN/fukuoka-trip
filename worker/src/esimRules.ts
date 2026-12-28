// eSIM 저장 형식과 검사 규칙. 앱(src/lib/esim.ts)과 Worker가 같이 쓴다.

export interface Esim {
  /** 활성화 코드 `LPA:1$SM-DP+주소$코드` */
  code: string;
  /** 사용 기간(일). 켠 때부터 24시간 × 일수 */
  days: number;
  /** 사용을 시작한 시각(ISO). null = 아직 시작 전 */
  startedAt: string | null;
}

export const MAX_DAYS = 90;

const CODE = /^LPA:1\$[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(:\d{1,5})?\$[A-Za-z0-9-]*(\$[0-9.]*(\$1?)?)?$/;

export const isEsimCode = (v: unknown): v is string => typeof v === 'string' && v.length <= 255 && CODE.test(v);
export const isEsimDays = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_DAYS;
