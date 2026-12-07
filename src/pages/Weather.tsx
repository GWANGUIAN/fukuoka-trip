import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ChevronLeft, Clock, CloudSun, Droplets, ExternalLink, Shirt, ShieldCheck, Thermometer, Wind, Activity } from 'lucide-react';
import { trip } from '../data/trip';
import { WeatherArt } from '../components/WeatherArt';
import { DAY_COLOR } from '../lib/labels';
import { formatDate, weekday } from '../lib/date';
import { API_URL } from '../lib/api';
import { intensityLabel, useWeatherAlerts, type WeatherAlerts } from '../lib/live';
import { outfitTips, useWeather, useWeatherWeek, weatherInfo, windLabel, type DayWeather } from '../lib/weather';

const JMA_URL = 'https://www.jma.go.jp/bosai/warning/#area_type=class20s&area_code=4013000';

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const tripDay = (date: string) => trip.days.find((d) => d.date === date)?.day;

/** 특보 배너: 경보 이상 = 빨강, 주의보 = 노랑, 없음 = 초록 한 줄 */
export function AlertBanner({ a, failed }: { a: WeatherAlerts | null; failed?: boolean }) {
  if (!API_URL) return null;
  if (!a && failed)
    return (
      <div className="wx-alert none small muted">
        <AlertTriangle size={15} /> 일본 기상청 특보를 불러오지 못했어요
      </div>
    );
  if (!a) return <div className="wx-alert none small muted">기상특보 확인 중…</div>;
  if (a.error && a.warnings.length === 0)
    return (
      <div className="wx-alert none small muted">
        <AlertTriangle size={15} /> 일본 기상청 특보를 불러오지 못했어요
      </div>
    );
  if (a.warnings.length === 0)
    return (
      <div className="wx-alert ok small">
        <ShieldCheck size={16} /> 후쿠오카시에 발표된 기상특보 없음
      </div>
    );
  return (
    <div className="stack" style={{ gap: 8 }}>
      {a.warnings.map((w) => (
        <div key={w.code} className={`wx-alert ${w.severity === 'advisory' ? 'advisory' : 'warning'}`}>
          <AlertTriangle size={18} style={{ flex: 'none' }} />
          <div style={{ flex: 1 }}>
            <div className="small" style={{ fontWeight: 800 }}>{w.label}</div>
            <div className="xs" style={{ opacity: 0.8 }}>
              {w.labelJa} · 후쿠오카시 · {hhmm(w.issuedAt)} {w.status}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function DayRow({ w, lo, hi, label }: { w: DayWeather; lo: number; hi: number; label: string }) {
  const { label: wl } = weatherInfo(w.code);
  const day = tripDay(w.date);
  const span = Math.max(1, hi - lo);
  return (
    <div className="wx-day">
      <div className="wx-day-name">
        <b className="small">{label}</b>
        <span className="xs faint">{formatDate(w.date, false)}</span>
      </div>
      <span className="wx-day-icon" title={wl}>
        <WeatherArt code={w.code} size={32} />
      </span>
      <span className={`xs wx-pop${w.pop >= 30 ? ' wet' : ''}`}>{w.pop >= 10 ? `${w.pop}%` : ''}</span>
      <span className="small muted wx-t">{w.min}°</span>
      <span className="wx-bar">
        <span style={{ left: `${((w.min - lo) / span) * 100}%`, right: `${((hi - w.max) / span) * 100}%` }} />
      </span>
      <span className="small wx-t" style={{ fontWeight: 700 }}>{w.max}°</span>
      {day && (
        <span className="wx-daytag" style={{ background: DAY_COLOR[day - 1] }}>
          D{day}
        </span>
      )}
    </div>
  );
}

export function WeatherPage() {
  const location = useLocation();
  const origin = location.state as { from?: string; day?: number } | null;
  const back = origin?.from === 'home' ? { to: '/', label: '홈' }
    : origin?.from === 'schedule' ? { to: `/schedule?day=${origin.day ?? 1}`, label: '일정' }
    : { to: '/info', label: '정보' };
  const { data, failed } = useWeatherWeek();
  const { data: alerts, failed: alertsFailed } = useWeatherAlerts();
  const tripWeather = useWeather();

  const days = data?.days.filter(Boolean) ?? [];
  const lo = Math.min(...days.map((d) => d.min));
  const hi = Math.max(...days.map((d) => d.max));
  const tripInWeek = trip.days.some((d) => days.some((w) => w.date === d.date));
  const cur = data ? weatherInfo(data.now.code, data.now.isDay) : null;
  const today = days[0];

  return (
    <div className="page">
      <div>
        <Link to={back.to} className="back-link"><ChevronLeft size={16} /> {back.label}</Link>
        <h1 className="page-title">후쿠오카 날씨</h1>
        <p className="page-sub">
          후쿠오카시 기준
          {data && ` · ${new Date(data.fetchedAt).getHours()}:${String(new Date(data.fetchedAt).getMinutes()).padStart(2, '0')} 갱신`}
          {failed && ' · 오프라인(마지막 정보)'}
        </p>
      </div>

      <AlertBanner a={alerts} failed={alertsFailed} />

      {data && cur ? (
        <div className={`card wx-now ${data.now.isDay ? 'day' : 'night'}`}>
          <div className="wx-now-main">
            <div>
              <div className="wx-now-eyebrow">FUKUOKA · 지금</div>
              <div className="wx-now-temp">{data.now.temp}°</div>
              <div className="small" style={{ fontWeight: 700 }}>
                {cur.label}
                {today && <span className="muted" style={{ fontWeight: 500 }}> · 최고 {today.max}° 최저 {today.min}°</span>}
              </div>
            </div>
            <WeatherArt code={data.now.code} isDay={data.now.isDay} size={112} />
          </div>
          <div className="wx-now-grid">
            <span><Thermometer size={14} /> 체감 {data.now.feels}°</span>
            <span><Droplets size={14} /> 습도 {data.now.humidity}%</span>
            <span><Wind size={14} /> 바람 {windLabel(data.now.wind)} {Math.round(data.now.wind / 3.6)}m/s</span>
          </div>
          {today && (
            <div className="row xs muted" style={{ gap: 6 }}>
              <Shirt size={13} /> {outfitTips(today).join(' · ')}
            </div>
          )}
        </div>
      ) : (
        <div className="card small muted">{failed ? '날씨를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.' : '날씨 불러오는 중…'}</div>
      )}

      {data && data.hours.length > 0 && (
        <section>
          <h2 className="section-title"><Clock size={16} /> 시간별</h2>
          <div className="card wx-hours" data-no-ptr>
            {data.hours.map((h, i) => {
              const weatherLabel = weatherInfo(h.code, h.hour >= 6 && h.hour < 18).label;
              return (
                <div key={h.time} className={`wx-hour${i === 0 ? ' now' : ''}`}>
                  <span className="xs muted">{i === 0 ? '지금' : h.hour === 0 ? '내일' : `${h.hour}시`}</span>
                  <span title={weatherLabel} aria-label={weatherLabel}><WeatherArt code={h.code} isDay={h.hour >= 6 && h.hour < 18} size={38} /></span>
                  <b className="small">{h.temp}°</b>
                  <span className={`xs wx-pop${h.pop >= 30 ? ' wet' : ''}`}>{h.pop >= 10 ? `${h.pop}%` : ' '}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {days.length > 0 && (
        <section>
          <h2 className="section-title"><CloudSun size={16} /> 7일 예보</h2>
          <div className="card list">
            {days.map((w, i) => (
              <DayRow key={w.date} w={w} lo={lo} hi={hi} label={i === 0 ? '오늘' : i === 1 ? '내일' : weekday(w.date)} />
            ))}
          </div>
        </section>
      )}

      {!tripInWeek && (
        <section>
          <h2 className="section-title"><CloudSun size={16} /> 여행 날씨</h2>
          <div className="card list">
            {trip.days.map((d) => {
              const w = tripWeather[d.date];
              if (!w) return null;
              const { label } = weatherInfo(w.code);
              return (
                <div key={d.date} className="wx-day">
                  <div className="wx-day-name">
                    <b className="small" style={{ color: DAY_COLOR[d.day - 1] }}>DAY {d.day}</b>
                    <span className="xs faint">{formatDate(d.date)}</span>
                  </div>
                  <span className="wx-day-icon" title={label}><WeatherArt code={w.code} size={32} /></span>
                  <span className="small" style={{ flex: 1 }}>{w.normal ? '1월 평년' : label} · 강수 {w.pop}%</span>
                  <span className="small"><b>{w.max}°</b> <span className="muted">/ {w.min}°</span></span>
                </div>
              );
            })}
            <div className="xs faint" style={{ paddingTop: 8 }}>
              {Object.values(tripWeather)[0]?.normal ? '아직 예보 전이라 1월 평년값이에요. 출발 16일 전부터 실제 예보로 바뀌어요.' : '여행 날짜 예보예요.'}
            </div>
          </div>
        </section>
      )}

      {alerts && alerts.quakes.length > 0 && (
        <section>
          <h2 className="section-title"><Activity size={16} /> 최근 지진 (후쿠오카현 체감)</h2>
          <div className="card list">
            {alerts.quakes.map((q) => (
              <div key={q.id} className="list-row">
                <span className={`wx-int${q.intensity >= '4' ? ' strong' : ''}`}>{q.intensity}</span>
                <div style={{ flex: 1 }}>
                  <div className="small" style={{ fontWeight: 700 }}>
                    {intensityLabel(q.intensity)}
                    {q.mag != null && <span className="muted" style={{ fontWeight: 500 }}> · 규모 {q.mag}</span>}
                  </div>
                  <div className="xs muted">{hhmm(q.at)} · 진원 {q.place || '조사 중'}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="footer-note">
        날씨 Open-Meteo · 특보·지진 일본 기상청(JMA)
        <br />
        <a href={JMA_URL} target="_blank" rel="noreferrer" className="row" style={{ display: 'inline-flex', gap: 3 }}>
          기상청 후쿠오카시 특보 페이지 <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}
