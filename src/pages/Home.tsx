import { Link } from 'react-router-dom';
import { AlertCircle, BedDouble, CalendarClock, ChevronRight, Compass, Plane, Store, Sun, Wine } from 'lucide-react';
import { trip } from '../data/trip';
import { items as conbiniItems } from '../data/conbini';
import { whiskies } from '../data/whiskies';
import { spots } from '../data/spots';
import { placeMap } from '../data/places';
import { ddayLabel, daysUntil, formatDate, tripPhase } from '../lib/date';
import { FlightRow } from '../components/FlightCard';
import { StatusBadge } from '../components/StatusBadge';
import { PlaceActions } from '../components/PlaceActions';
import { DAY_COLOR } from '../lib/labels';
import { rainSummary, useWeather, useWeatherWeek, weatherInfo } from '../lib/weather';
import { WeatherArt } from '../components/WeatherArt';
import { WeatherChip } from '../components/Weather';

const PICKS = [
  { to: '/info/conbini', icon: Store, tone: 'cvs', label: '편의점', sub: `추천 ${conbiniItems.length}개` },
  { to: '/info/whisky', icon: Wine, tone: 'whisky', label: '위스키', sub: `추천 ${whiskies.length}개` },
  { to: '/info/spots', icon: Compass, tone: 'spots', label: '여행지', sub: `일정 밖 ${spots.length}곳` },
];

export function Home() {
  const phase = tripPhase();
  const weather = useWeather();
  const { data: currentWeather, failed: weatherFailed } = useWeatherWeek();
  const todayWeather = phase.kind === 'during' ? weather[trip.days[phase.day - 1]?.date] : undefined;
  const todayRain = todayWeather ? rainSummary(todayWeather) : null;
  const hotel = placeMap[trip.hotel.placeId];
  const upcoming = trip.todos.filter((t) => daysUntil(t.date) >= 0).slice(0, 3);
  const undecided = trip.days.flatMap((d) =>
    d.items.filter((i) => i.status === 'pending').map((i) => ({ day: d.day, item: i })),
  );

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-kicker">FUKUOKA · 2027</div>
        <h1 className="hero-title">지연이와 아이들의<br />후쿠오카 여행</h1>
        <div className="hero-date">
          {formatDate(trip.startDate)} – {formatDate(trip.endDate)} · 2박 3일
        </div>
        <div className="hero-dday">
          <div className="members">
            {trip.members.map((m) => (
              <span key={m} className="member">{m}</span>
            ))}
          </div>
          <div className="num">
            {phase.kind === 'before' ? `D-${phase.days}` : phase.kind === 'during' ? `DAY ${phase.day}` : '끝!'}
          </div>
        </div>
      </section>

      <Link to="/info/weather" state={{ from: 'home' }} className="home-weather" aria-label="후쿠오카 날씨 자세히 보기">
        {currentWeather ? (
          <>
            <WeatherArt code={currentWeather.now.code} isDay={currentWeather.now.isDay} size={54} />
            <div className="home-weather-copy">
              <span className="home-weather-label">후쿠오카 지금{weatherFailed ? ' · 마지막 정보' : ''}</span>
              <span><strong>{currentWeather.now.temp}°</strong> <b>{weatherInfo(currentWeather.now.code, currentWeather.now.isDay).label}</b></span>
            </div>
            {currentWeather.days[0] && <span className="home-weather-range">최고 {currentWeather.days[0].max}°<br />최저 {currentWeather.days[0].min}°</span>}
          </>
        ) : (
          <div className="home-weather-copy">
            <span className="home-weather-label">후쿠오카 지금</span>
            <b>{weatherFailed ? '날씨를 불러오지 못했어요' : '날씨 확인 중…'}</b>
          </div>
        )}
        <ChevronRight size={18} aria-hidden="true" />
      </Link>

      {phase.kind === 'during' && (
        <Link to={`/schedule?day=${phase.day}`} className="card today-card row">
          <Sun size={20} color="var(--primary)" />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>오늘은 {phase.day}일차 · {trip.days[phase.day - 1]?.title}</div>
            <div className="small muted">{todayRain ?? '오늘 일정 바로 보기'}</div>
          </div>
          <ChevronRight size={18} />
        </Link>
      )}

      <section>
        <h2 className="section-title">
          <CalendarClock size={16} /> 일자별 일정
        </h2>
        <div className="stack">
          {trip.days.map((d) => (
            <Link key={d.day} to={`/schedule?day=${d.day}`} className="card row" style={{ padding: 14 }}>
              <span className="dday-chip" style={{ background: 'transparent', color: DAY_COLOR[d.day - 1], border: `1.5px solid ${DAY_COLOR[d.day - 1]}` }}>
                DAY {d.day}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{d.title}</div>
                <div className="xs faint">{formatDate(d.date)} · {d.theme}</div>
              </div>
              <WeatherChip w={weather[d.date]} />
              <ChevronRight size={18} className="faint" />
            </Link>
          ))}
        </div>
      </section>

      <nav className="home-picks" aria-label="추천 모음">
        {PICKS.map(({ to, icon: Icon, tone, label, sub }) => (
          <Link key={to} to={to} state={{ from: 'home' }} className="card home-pick">
            <span className={`whisky-entry-icon ${tone}`}><Icon size={20} /></span>
            <span className="small" style={{ fontWeight: 700 }}>{label}</span>
            <span className="xs faint">{sub}</span>
          </Link>
        ))}
      </nav>

      <section>
        <h2 className="section-title"><Plane size={16} /> 항공편 <span className="more">{trip.baggage}</span></h2>
        <div className="card">
          {trip.flights.map((f, i) => (
            <div key={f.code}>
              {i > 0 && <div className="divider" />}
              <FlightRow f={f} />
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title"><BedDouble size={16} /> 숙소</h2>
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontWeight: 700 }}>{hotel.name}</div>
              <div className="xs faint">{trip.hotel.condition}</div>
            </div>
            <StatusBadge status={trip.hotel.status} label={trip.hotel.statusNote} />
          </div>
          {trip.hotel.details && (
            <dl className="kv-grid">
              {trip.hotel.details.map((d) => (
                <div key={d.label}>
                  <dt>{d.label}</dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="small muted">{hotel.memo}</div>
          <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
            {trip.hotel.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
          <PlaceActions place={hotel} />
        </div>
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="section-title">
            <CalendarClock size={16} /> 다가오는 예약 오픈 · 할 일
            <Link to="/checklist" className="more">전체 보기</Link>
          </h2>
          <div className="card list">
            {upcoming.map((t) => (
              <div key={t.id} className="list-row">
                <span className="dday-chip">{ddayLabel(t.date)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="small" style={{ fontWeight: 600 }}>{t.title}</div>
                  <div className="xs faint">{formatDate(t.date.split('T')[0])}</div>
                </div>
                {t.url && <a className="btn" href={t.url} target="_blank" rel="noreferrer">열기</a>}
              </div>
            ))}
          </div>
        </section>
      )}

      {undecided.length > 0 && (
        <section>
          <h2 className="section-title"><AlertCircle size={16} /> 아직 조율 중</h2>
          <div className="card list">
            {undecided.map(({ day, item }) => (
              <Link key={item.id} to={`/schedule?day=${day}`} className="list-row">
                <span className="badge pending">DAY {day}</span>
                <div style={{ flex: 1, minWidth: 0 }} className="small">
                  <b>{item.time}</b> {item.title}
                </div>
                <ChevronRight size={16} className="faint" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="footer-note">마지막 업데이트 {trip.updatedAt}</div>
    </div>
  );
}
