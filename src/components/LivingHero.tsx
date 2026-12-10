import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { trip } from '../data/trip';
import { currentTime, daysUntil, formatDate, tripPhase } from '../lib/date';
import { apiFetch, useAuth } from '../lib/api';
import planeImage from '../assets/hero/plane-friends.webp';
import jinairLogo from '../assets/hero/jinair-color.png';
import gwangui from '../assets/hero/friend-0.webp';
import subin from '../assets/hero/friend-1.webp';
import jiyeon from '../assets/hero/friend-2.webp';
import type { NowWeather } from '../lib/weather';

const portraits: Record<string, string> = { '안광의': gwangui, '조수빈': subin, '이지연': jiyeon };

const friends = [
  { name: '광의', line: '라멘 먹고 싶다!' },
  { name: '수빈', line: '후쿠오카로 출발!' },
  { name: '지연', line: '뭐부터 먹을까?' },
];

function Precipitation({ kind }: { kind: 'rain' | 'snow' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    const drops = Array.from({ length: 45 }, () => ({ x: Math.random(), y: Math.random(), speed: .002 + Math.random() * .004, size: 1 + Math.random() * 2 }));
    const draw = () => {
      width = canvas.clientWidth; height = canvas.clientHeight;
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      context.clearRect(0, 0, width, height);
      context.strokeStyle = 'rgba(255,255,255,.45)'; context.fillStyle = 'rgba(255,255,255,.8)';
      drops.forEach((drop) => {
        drop.y = (drop.y + drop.speed * (kind === 'snow' ? .3 : 1)) % 1;
        const x = drop.x * width, y = drop.y * height;
        context.beginPath();
        if (kind === 'snow') { context.arc(x, y, drop.size, 0, Math.PI * 2); context.fill(); }
        else { context.moveTo(x, y); context.lineTo(x - 3, y + 10); context.stroke(); }
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [kind]);
  return <canvas ref={ref} className="hero-precipitation" aria-hidden="true" />;
}

function BookingReference() {
  const [reference, setReference] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    let active = true;
    apiFetch<{ reference: string | null }>('/flight-booking', { cache: 'no-store' })
      .then((data) => { if (active) setReference(data.reference); })
      .catch(() => { if (active) setStatus('예약번호를 불러오지 못했어요'); });
    return () => { active = false; };
  }, []);
  const copy = async () => {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      setStatus('복사했어요');
    } catch {
      setStatus('복사하지 못했어요');
    }
  };
  return <div className="ticket-booking" onClick={(event) => event.stopPropagation()}>
    <div><span>BOOKING REFERENCE · 항공사 예약번호</span>{reference && <b>{reference}</b>}</div>
    {reference && <button type="button" onClick={copy} aria-label="항공사 예약번호 복사">{status === '복사했어요' ? <Check size={17} /> : <Copy size={17} />}</button>}
    {status && <span className="ticket-booking-status" role="status">{status}</span>}
  </div>;
}

export function LivingHero({ weather }: { weather?: NowWeather }) {
  const auth = useAuth();
  const [flipped, setFlipped] = useState(false);
  const [now, setNow] = useState(currentTime);
  const [talking, setTalking] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(currentTime()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (talking === null) return;
    const timer = window.setTimeout(() => setTalking(null), 3000);
    return () => window.clearTimeout(timer);
  }, [talking]);
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', hour: 'numeric', hourCycle: 'h23' }).format(now));
  const sky = hour >= 18 || hour < 6 ? 'night' : hour >= 16 ? 'sunset' : 'day';
  const phase = tripPhase(now);
  const remaining = Math.max(0, daysUntil(trip.startDate, now));
  const progress = Math.max(0, Math.min(1, 1 - remaining / 90));
  const code = weather?.code;
  const precipitation = code !== undefined && [71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : code !== undefined && [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code) ? 'rain' : null;

  const flight = trip.flights[0];
  return <section className="hero-flip" aria-label="여행 히어로와 탑승권">
    <div className={`hero-flip-inner ${flipped ? 'is-flipped' : ''}`}>
    <div className={`hero hero-face living-hero living-hero--${sky}`} aria-hidden={flipped} onClick={() => setFlipped(true)}>
    <div className="hero-kicker">FUKUOKA · 2027</div>
    <h1 className="hero-title">지연이와 아이들의<br />후쿠오카 여행</h1>
    <div className="hero-date">{formatDate(trip.startDate)} – {formatDate(trip.endDate)} · 2박 3일</div>
    <div className="hero-dday"><div className="members">{trip.members.map((m) => <span key={m} className="member">{m}</span>)}</div><div className="num">{phase.kind === 'before' ? `D-${phase.days}` : phase.kind === 'during' ? `DAY ${phase.day}` : '끝!'}</div></div>
    <div className="hero-scene" aria-label={`인천에서 후쿠오카까지 여행 준비 ${Math.round(progress * 100)}%`}>
      <div className="hero-route"><span>INCHEON</span>
      <div className="hero-route-line"><span className="hero-route-progress" style={{ width: `${progress * 100}%` }} /><span className="hero-route-dot" style={{ left: `${progress * 100}%` }} />
      <div className="hero-plane-position" style={{ left: `${progress * 100}%` }}>
        <div className={`hero-plane ${talking !== null ? 'is-talking' : ''}`}>
          <img src={planeImage} alt="광의, 수빈, 지연이 함께 탄 비행기" />
          <div className="hero-passengers">{friends.map((friend, i) => <button key={friend.name} type="button" tabIndex={flipped ? -1 : 0} className="hero-friend" onClick={(event) => { event.stopPropagation(); setTalking(i); }} aria-label={`${friend.name}의 말 듣기`} />)}</div>
        </div>
        {talking !== null && <div className="hero-bubble" role="status">{friends[talking].line}</div>}
      </div>
      </div><span>FUKUOKA</span></div>
      {sky === 'night' && <div className="hero-lights" aria-hidden="true"><i /><i /><i /></div>}
      {precipitation && <Precipitation kind={precipitation} />}
    </div>
    <button type="button" className="hero-flip-hint" tabIndex={flipped ? -1 : 0} onClick={(event) => { event.stopPropagation(); setFlipped(true); }}>탑승권 보기 <span aria-hidden="true">↗</span></button>
    </div>
    <div className="hero-face hero-ticket" aria-hidden={!flipped} onClick={() => setFlipped(false)}>
      <div className="ticket-shine" aria-hidden="true" />
      <div className="ticket-top"><img className="ticket-logo" src={jinairLogo} alt="진에어" /><span>BOARDING PASS</span></div>
      <div className="ticket-heading">FUKUOKA TRIP <span>여행 탑승권</span></div>
      <div className="ticket-route"><div><strong>ICN</strong><span>인천</span></div><div className="ticket-route-mark"><span>✈</span><i /></div><div><strong>FUK</strong><span>후쿠오카</span></div></div>
      <div className="ticket-details"><div><span>DATE</span><b>{formatDate(trip.startDate)}</b></div><div><span>FLIGHT</span><b>{flight.code}</b></div><div><span>DEPARTURE</span><b>{flight.depTime}</b></div><div><span>ARRIVAL</span><b>{flight.arrTime}</b></div></div>
      {auth && flipped && <BookingReference key={auth.token} />}
      <div className="ticket-divider" />
      <div className="ticket-bottom">
        {auth ? <div className="ticket-passenger">
          {portraits[auth.member] && <div className="ticket-portrait"><img src={portraits[auth.member]} alt="" /></div>}
          <div><span>PASSENGER · 탑승자</span><b>{auth.member}</b></div>
        </div> : <div><span>TRAVELERS</span><b>{trip.members.join(' · ')}</b></div>}
        <div className="ticket-barcode" aria-hidden="true" />
      </div>
      <button type="button" className="ticket-back" tabIndex={flipped ? 0 : -1} onClick={(event) => { event.stopPropagation(); setFlipped(false); }}>← 다시 하늘 보기</button>
    </div>
    </div>
  </section>;
}
