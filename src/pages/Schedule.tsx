import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ChevronDown, Route } from 'lucide-react';
import { trip } from '../data/trip';
import { placeMap } from '../data/places';
import type { Place, ScheduleItem } from '../data/types';
import { LegRow } from '../components/LegRow';
import { currentTime, formatDate, parseDate, timeToMinutes, tripPhase, weekday } from '../lib/date';
import { routeUrl } from '../lib/maps';
import { DAY_COLOR } from '../lib/labels';
import { StatusBadge } from '../components/StatusBadge';
import { PlaceRow, type OpenAt } from '../components/PlaceRow';
import { DayWeatherLine } from '../components/Weather';
import { useWeather } from '../lib/weather';
import { hasWarning, useWeatherAlerts } from '../lib/live';
import { ItemPhotos } from '../components/album/ItemPhotos';
import { CalendarButton } from '../components/CalendarButton';

function nowItemId(items: ScheduleItem[]): string | null {
  const d = currentTime();
  const mins = d.getHours() * 60 + d.getMinutes();
  let found: string | null = null;
  for (const it of items) {
    const t = timeToMinutes(it.time);
    if (t !== null && t <= mins) found = it.id;
  }
  return found;
}

function TimelineItem({ item, day, isNow, color, prev, next, at }: { item: ScheduleItem; day: number; isNow: boolean; color: string; prev?: Place; next?: Place; at?: OpenAt }) {
  const [altOpen, setAltOpen] = useState(false);
  const mains = item.places.map((id) => placeMap[id]).filter(Boolean);
  const alts = (item.alternatives ?? []).map((id) => placeMap[id]).filter(Boolean);
  const route = mains.length > 2 ? routeUrl(mains) : null;
  const walkin = item.status === 'walkin';
  const candidates = [...mains, ...alts];

  return (
    <div className={`tl-item${isNow ? ' now' : ''}`} style={{ ['--day-color' as string]: color }}>
      <div className="tl-time">{item.time}</div>
      <span className="tl-dot" />
      <div className="tl-body">
        <div className="tl-card">
          <div className="tl-title">
            <h3>{item.title}</h3>
            <div className="tl-actions">
              <StatusBadge status={item.status} />
              <CalendarButton day={day} item={item} />
            </div>
          </div>
          {item.note && <div className="tl-note">{item.note}</div>}
          {prev && mains[0] && (
            <div className="leg-wrap">
              <span className="faint xs">{prev.name}에서</span>
              <LegRow from={prev} to={mains[0]} />
            </div>
          )}
          {walkin && (
            <>
              <div className="walkin-head">워크인 후보 · 당일 순번대로 시도</div>
              <div className="walkin-box">
                {candidates.map((p, i) => (
                  <div key={p.id}>
                    <PlaceRow place={p} index={i + 1} at={at} />
                    {next && (
                      <div className="leg-wrap">
                        <span className="faint xs">{next.name}까지</span>
                        <LegRow from={p} to={next} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          {!walkin && mains.map((p, i) => (
            <div key={p.id}>
              {i > 0 && (
                <div className="leg-wrap inner">
                  <LegRow from={mains[i - 1]} to={p} />
                </div>
              )}
              <PlaceRow place={p} index={mains.length > 1 ? i + 1 : undefined} at={at} />
            </div>
          ))}
          {route && (
            <div style={{ marginTop: 10 }}>
              <a className="btn navy" href={route} target="_blank" rel="noreferrer">
                <Route size={14} /> 전체 동선 구글맵으로 보기
              </a>
            </div>
          )}
          <ItemPhotos day={day} item={item} />
          {!walkin && alts.length > 0 && (
            <>
              <button className="alt-toggle" onClick={() => setAltOpen((o) => !o)}>
                대안 · 후보 {alts.length}곳
                <ChevronDown size={14} style={{ transform: altOpen ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
              </button>
              {altOpen && (
                <div className="alt-box">
                  {alts.map((p) => <PlaceRow key={p.id} place={p} at={at} />)}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function Schedule() {
  const [params, setParams] = useSearchParams();
  const phase = tripPhase();
  const todayDay = phase.kind === 'during' ? phase.day : null;
  const paramDay = Number(params.get('day'));
  const day = paramDay >= 1 && paramDay <= trip.days.length ? paramDay : (todayDay ?? 1);
  const current = trip.days[day - 1];
  const color = DAY_COLOR[day - 1];
  const weather = useWeather();
  // 기상특보 배지는 여행 중에만 (그 전엔 부르지 않음)
  const { data: alerts } = useWeatherAlerts(todayDay != null);

  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  const nowId = useMemo(
    () => (todayDay === day ? nowItemId(current.items) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayDay, day, current, tick],
  );

  // 여행 당일에는 지금 일정에서 시작 (첫 일정이면 날씨 줄까지 보이게 맨 위). 1분 갱신 때는 움직이지 않는다
  useEffect(() => {
    const now = document.querySelector('.tl-item.now');
    if (now && now.previousElementSibling) now.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }, [day]);

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      <div className="day-tabs" role="tablist">
        {trip.days.map((d) => (
          <button
            key={d.day}
            role="tab"
            aria-selected={d.day === day}
            className={`day-tab${d.day === day ? ' active' : ''}`}
            onClick={() => setParams({ day: String(d.day) }, { replace: true })}
          >
            <div className="d">
              DAY {d.day}
              {todayDay === d.day && <span className="today-dot" />}
            </div>
            <div className="w">{formatDate(d.date, false)} {weekday(d.date)}</div>
          </button>
        ))}
      </div>

      <div className="day-head">
        <div className="xs" style={{ color, fontWeight: 700 }}>DAY {day} · {formatDate(current.date)}</div>
        <div className="t">{current.title}</div>
        <div className="small muted">{current.theme}</div>
        <DayWeatherLine w={weather[current.date]} />
        {todayDay === day && alerts && alerts.warnings.length > 0 && (
          <Link to="/info/weather" state={{ from: 'schedule', day }} className={`wx-badge ${hasWarning(alerts) ? 'warning' : 'advisory'}`}>
            <AlertTriangle size={13} /> {alerts.warnings.map((w) => w.label).join(' · ')}
          </Link>
        )}
      </div>

      <div className="timeline">
        {current.items.map((it, idx) => {
          // 직전 일정의 마지막 장소 → 이번 일정 첫 장소 이동 정보
          const prevItem = current.items.slice(0, idx).reverse().find((p) => p.places.length > 0);
          const prev = prevItem ? placeMap[prevItem.places[prevItem.places.length - 1]] : undefined;
          const nextItem = current.items.slice(idx + 1).find((n) => n.places.length > 0);
          const next = nextItem ? placeMap[nextItem.places[0]] : undefined;
          // 영업 배지 기준 시각: 여행 당일이면 지금, 아니면 일정 예정 시각(HH:MM일 때만)
          const at: OpenAt | undefined =
            todayDay === day
              ? { date: currentTime(), mode: 'live' }
              : timeToMinutes(it.time) !== null
                ? { date: parseDate(`${current.date}T${it.time}`), mode: 'plan' }
                : undefined;
          return <TimelineItem key={it.id} item={it} day={day} isNow={it.id === nowId} color={color} prev={prev} next={next} at={at} />;
        })}
      </div>

      {current.excluded && current.excluded.length > 0 && (
        <div className="excluded-list">
          <span>제외됨</span>
          {current.excluded.map((id) => (
            <span key={id} className="badge excluded">{placeMap[id]?.name ?? id}</span>
          ))}
        </div>
      )}
    </div>
  );
}
