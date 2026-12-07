import { useState } from 'react';
import { BarChart3, Clock, DoorOpen, Luggage, Plane, Radio } from 'lucide-react';
import type { Flight } from '../data/types';
import { currentTime, formatDate, parseDate } from '../lib/date';
import { API_URL } from '../lib/api';
import { useLive } from '../lib/live';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';

interface FlightLive {
  available: boolean;
  reason?: string;
  scheduled?: string | null;
  estimated?: string | null;
  delayMin?: number;
  remark?: string | null;
  gate?: string | null;
  checkin?: string | null;
  terminal?: string | null;
  carousel?: string | null;
  exit?: string | null;
  checkedAt?: string;
}

interface Crowd {
  available: boolean;
  hours?: { hour: number; t2: number }[];
  checkedAt?: string;
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (date: string, n: number) => {
  const d = parseDate(date);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const md = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

/** 인천 출발이면 dep, 인천 도착이면 arr */
const dirOf = (f: Flight) => (f.depAirport.includes('인천') ? 'dep' : f.arrAirport.includes('인천') ? 'arr' : null);

function statusChip(l: FlightLive): { text: string; tone: 'ok' | 'warn' | 'bad' | 'info' } {
  const r = l.remark ?? '';
  if (r.includes('결항')) return { text: '결항', tone: 'bad' };
  if ((l.delayMin ?? 0) >= 15 || r.includes('지연')) return { text: `지연 ${l.estimated ?? ''}`.trim(), tone: 'warn' };
  if (r) return { text: r, tone: r.includes('탑승') ? 'info' : 'ok' };
  return { text: '정시', tone: 'ok' };
}

/** 당일: 인천공항 실시간 줄 / 그 전: 안내 한 줄 */
function LiveLine({ f }: { f: Flight }) {
  const dir = dirOf(f);
  const today = ymd(currentTime());
  const isDay = today === f.date;
  const path = dir && isDay ? `/live/flight?id=${f.code}&date=${f.date}&dir=${dir}` : null;
  const { data, loading } = useLive<FlightLive>(path, `fk-flight-${f.code}-${f.date}`, 2 * 60_000);
  if (!API_URL || !dir) return null;
  if (today > f.date) return null;
  if (!isDay)
    return (
      <div className="flight-live muted">
        <Radio size={13} /> {md(f.date)} {dir === 'dep' ? '새벽부터 탑승구·체크인 카운터·지연' : '도착 후 수하물 수취대'} 실시간 표시
      </div>
    );
  if (!data?.available)
    return <div className="flight-live muted"><Radio size={13} /> {loading ? '인천공항 정보 확인 중…' : '인천공항 운항 정보가 아직 없어요'}</div>;
  if (dir === 'arr')
    return (
      <div className="flight-live">
        <span className="live-chip ok">{data.remark ?? '도착 예정'} {data.estimated ?? data.scheduled}</span>
        {data.carousel && <span><Luggage size={13} /> 수하물 <b>{data.carousel}</b>번</span>}
        {data.exit && <span><DoorOpen size={13} /> 출구 <b>{data.exit}</b></span>}
      </div>
    );
  const s = statusChip(data);
  return (
    <div className="flight-live">
      <span className={`live-chip ${s.tone}`}>{s.text}</span>
      <span>탑승구 <b>{data.gate ?? '미정'}</b></span>
      {data.checkin && <span>체크인 <b>{data.checkin}</b></span>}
      {data.estimated && <span className="faint">출발 {data.scheduled} → {data.estimated}</span>}
    </div>
  );
}

/** T2 출국장 시간대별 예상 인원 → 권장 도착 시각 */
function CrowdSheet({ f, onClose }: { f: Flight; onClose: () => void }) {
  const { data, loading, failed } = useLive<Crowd>(`/live/crowd?date=${f.date}`, `fk-crowd-${f.date}`, 30 * 60_000);
  const dep = toMin(f.depTime);
  const base = dep - 150; // 국제선 출발 2시간 30분 전
  const hours = data?.hours ?? [];
  const max = Math.max(1, ...hours.map((h) => h.t2));
  const from = Math.max(0, Math.floor(base / 60) - 1);
  const to = Math.floor(dep / 60);
  const shown = hours.filter((h) => h.hour >= from && h.hour <= to);
  const level = (n: number) => (n / max >= 0.7 ? 'busy' : n / max >= 0.4 ? 'mid' : 'calm');
  const LEVEL = { busy: '혼잡', mid: '보통', calm: '여유' } as const;
  // 보안검색을 지날 즈음(도착 + 45분)의 시간대가 혼잡하면 30분 당겨서
  const passHour = Math.floor((base + 45) / 60);
  const passSlot = hours.find((h) => h.hour === passHour);
  const rec = passSlot && level(passSlot.t2) === 'busy' ? base - 30 : base;

  return (
    <Modal title={`인천 T2 출국장 · ${md(f.date)}`} onClose={onClose}>
      <div className="stack">
        {!data?.available ? (
          <div className="small muted">
            {loading ? '불러오는 중…' : failed ? '불러오지 못했어요. 인터넷 연결을 확인해 주세요.' : `예상 인원은 전날(${md(addDays(f.date, -1))})부터 나와요.`}
          </div>
        ) : (
          <>
            <div className="crowd-rec">
              <Clock size={18} />
              <div>
                <div className="small muted">권장 공항 도착</div>
                <div className="crowd-rec-time">{fmtMin(rec)}까지</div>
                <div className="xs muted">
                  출발 {f.depTime} · {rec < base ? `${passHour}시대 출국장이 붐벼서 30분 일찍` : '출발 2시간 30분 전 기준'}
                </div>
              </div>
            </div>
            <div className="crowd-bars">
              {shown.map((h) => {
                const lv = level(h.t2);
                const mine = h.hour === Math.floor(rec / 60) || h.hour === passHour;
                return (
                  <div key={h.hour} className={`crowd-row${mine ? ' mine' : ''}`}>
                    <span className="xs crowd-h">{h.hour}시</span>
                    <span className="crowd-track">
                      <span className={`crowd-fill ${lv}`} style={{ width: `${(h.t2 / max) * 100}%` }} />
                    </span>
                    <span className="xs crowd-n">{h.t2.toLocaleString('ko-KR')}명</span>
                    <span className={`xs crowd-lv ${lv}`}>{LEVEL[lv]}</span>
                  </div>
                );
              })}
            </div>
            <div className="xs faint">
              인천국제공항공사 승객예고(T2 출국장 1·2 합계, 시간당 예상 인원). 예상치라 실제와 다를 수 있어요. 진에어 체크인은 보통 출발 3시간 전 시작, 60분 전 마감.
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

export function FlightRow({ f }: { f: Flight }) {
  const [crowd, setCrowd] = useState(false);
  const today = ymd(currentTime());
  const crowdOpen = !!API_URL && dirOf(f) === 'dep' && today >= addDays(f.date, -1) && today <= f.date;
  return (
    <div>
      <div className="flight-head">
        <span><b>{f.direction}</b> <span className="faint">· {f.airline} {f.code} · {formatDate(f.date)}</span></span>
        <StatusBadge status={f.status} />
      </div>
      <div className="flight">
        <div>
          <div className="time">{f.depTime}</div>
          <div className="apt">{f.depAirport}</div>
        </div>
        <div className="mid">
          <Plane size={16} />
          <div className="line" />
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="time">{f.arrTime}</div>
          <div className="apt">{f.arrAirport}</div>
        </div>
      </div>
      <LiveLine f={f} />
      {API_URL && dirOf(f) === 'dep' && today <= f.date && (
        <button className="btn" style={{ marginTop: 10 }} onClick={() => setCrowd(true)} disabled={!crowdOpen}>
          <BarChart3 size={14} /> 출국장 혼잡도 · 몇 시까지 갈까{!crowdOpen && ` (${md(addDays(f.date, -1))}부터)`}
        </button>
      )}
      {crowd && <CrowdSheet f={f} onClose={() => setCrowd(false)} />}
    </div>
  );
}
