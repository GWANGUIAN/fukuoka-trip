import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { APIProvider, AdvancedMarker, Map } from '@vis.gl/react-google-maps';
import { ChevronLeft, ChevronRight, Clock, ExternalLink, MapPinOff, Navigation, Snowflake, Ticket, TrainFront, X, CalendarX } from 'lucide-react';
import { trip } from '../data/trip';
import { placeMap } from '../data/places';
import { KIND_LABEL, RANGE_LABEL, spotImageCount, spotImg, spotMap, spots, type Spot } from '../data/spots';
import { MAPS_KEY, MAP_ID } from '../lib/maps';
import { distanceM } from '../lib/geo';
import { SpotThumb } from './Spots';

function Viewer({ spot, count, index, onClose, onGo }: { spot: Spot; count: number; index: number; onClose: () => void; onGo: (i: number) => void }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && index < count) onGo(index + 1);
      if (e.key === 'ArrowLeft' && index > 1) onGo(index - 1);
    };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [index, count, onClose, onGo]);
  return (
    <div className="spot-viewer" data-no-ptr onClick={onClose}>
      <button className="spot-viewer-x" onClick={onClose} aria-label="닫기"><X size={22} /></button>
      <img src={spotImg(spot.id, index)} alt={`${spot.name} ${index}`} onClick={(e) => e.stopPropagation()} />
      {index > 1 && <button className="spot-viewer-nav l" onClick={(e) => { e.stopPropagation(); onGo(index - 1); }} aria-label="이전"><ChevronLeft size={26} /></button>}
      {index < count && <button className="spot-viewer-nav r" onClick={(e) => { e.stopPropagation(); onGo(index + 1); }} aria-label="다음"><ChevronRight size={26} /></button>}
      <span className="spot-viewer-count">{index} / {count}</span>
    </div>
  );
}

export function SpotDetailPage() {
  const { id = '' } = useParams();
  const { state } = useLocation();
  const spot = spotMap[id];
  const [view, setView] = useState(0);
  useEffect(() => { window.scrollTo(0, 0); setView(0); }, [id]);

  const near = useMemo(() => {
    if (!spot) return null;
    const all = trip.days.flatMap((d) => d.items.flatMap((it) => it.places.map((pid) => ({ day: d.day, p: placeMap[pid] })))).filter((x) => x.p);
    let best: { day: number; name: string; m: number } | null = null;
    for (const x of all) {
      const m = distanceM(spot, x.p);
      if (!best || m < best.m) best = { day: x.day, name: x.p.name, m };
    }
    return best;
  }, [spot]);

  if (!spot) return <Navigate to="/info/spots" state={state} replace />;

  const count = spotImageCount(spot.id);
  const idx = spots.findIndex((s) => s.id === spot.id);
  const prev = spots[(idx - 1 + spots.length) % spots.length];
  const next = spots[(idx + 1) % spots.length];
  const used = new Set<number>([1]);
  const q = encodeURIComponent(spot.query ?? spot.nameJa);
  const mapsOpen = `https://www.google.com/maps/search/?api=1&query=${q}`;
  const mapsDir = `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=transit`;
  const similar = spots.filter((s) => s.id !== spot.id && (s.kind === spot.kind || s.range === spot.range)).slice(0, 3);
  const nearKm = near ? (near.m < 1000 ? `${Math.round(near.m / 10) * 10}m` : `${(near.m / 1000).toFixed(1)}km`) : '';

  return (
    <div className="page spot-detail">
      <Link to="/info/spots" state={state} className="back-link"><ChevronLeft size={16} /> 여행지 추천</Link>

      <div className="spot-hero">
        {count > 0 ? <img src={spotImg(spot.id, 1)} alt={spot.name} onClick={() => setView(1)} /> : <div className="spot-noimg spot-hero-img" />}
        <div className="spot-hero-cap">
          <div className="spot-card-tags xs on-img">
            <span>{KIND_LABEL[spot.kind]}</span>
            <span>{spot.area}</span>
            <span className={spot.range === 'daytrip' ? 'trip' : ''}>{RANGE_LABEL[spot.range]}</span>
          </div>
          <h1>{spot.name}</h1>
          <div className="spot-ja">{spot.nameJa}</div>
        </div>
      </div>

      <dl className="spot-quick">
        <div><dt><TrainFront size={13} /> 가는 법</dt><dd>하카타역에서 약 {spot.access.minutes}분</dd></div>
        <div><dt><Clock size={13} /> 소요</dt><dd>{spot.durationText}</dd></div>
        {spot.hours && <div><dt><Clock size={13} /> 시간</dt><dd>{spot.hours}</dd></div>}
        {spot.price && <div><dt><Ticket size={13} /> 비용</dt><dd>{spot.price}</dd></div>}
        {spot.closed && <div><dt><CalendarX size={13} /> 휴무</dt><dd>{spot.closed}</dd></div>}
      </dl>

      <p className="spot-lead">{spot.lead}</p>

      {spot.sections.map((sec) => {
        const imgs = (sec.imgs ?? []).filter((n) => n <= count && !used.has(n));
        imgs.forEach((n) => used.add(n));
        return (
          <section key={sec.heading} className="spot-sec">
            <h2>{sec.heading}</h2>
            {sec.body.map((t, i) => <p key={i}>{t}</p>)}
            {imgs.length > 0 && (
              <div className={`spot-figs${imgs.length > 1 ? ' two' : ''}`}>
                {imgs.map((n) => (
                  <button key={n} onClick={() => setView(n)} aria-label={`${spot.name} 사진 ${n}`}>
                    <img src={spotImg(spot.id, n)} alt={`${spot.name} ${n}`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {spot.winterTip && (
        <div className="spot-tip">
          <Snowflake size={16} />
          <div><b>1월 여행 팁</b><div className="small">{spot.winterTip}</div></div>
        </div>
      )}

      {(() => {
        const rest = Array.from({ length: count }, (_, i) => i + 1).filter((n) => !used.has(n));
        return rest.length > 0 ? (
          <section className="spot-sec">
            <h2>사진 더 보기</h2>
            <div className="spot-gallery">
              {rest.map((n) => <button key={n} onClick={() => setView(n)}><img src={spotImg(spot.id, n)} alt={`${spot.name} ${n}`} loading="lazy" /></button>)}
            </div>
          </section>
        ) : null;
      })()}

      <section className="spot-sec">
        <h2>위치</h2>
        <div className="map-wrap spot-map">
          {MAPS_KEY ? (
            <APIProvider apiKey={MAPS_KEY} language="ko" region="JP">
              <Map mapId={MAP_ID} defaultCenter={{ lat: spot.lat, lng: spot.lng }} defaultZoom={spot.range === 'daytrip' ? 12 : 15} gestureHandling="cooperative" disableDefaultUI zoomControl clickableIcons={false}>
                <AdvancedMarker position={{ lat: spot.lat, lng: spot.lng }} title={spot.name}><div className="pin sel" style={{ background: 'var(--primary)' }}><span>★</span></div></AdvancedMarker>
              </Map>
            </APIProvider>
          ) : (
            <div className="map-fallback">
              <MapPinOff size={28} className="faint" />
              <div className="small muted">지도 API 키가 없어 지도를 표시할 수 없어요. 아래 버튼으로 구글맵을 열어 주세요.</div>
            </div>
          )}
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <a className="btn navy" href={mapsOpen} target="_blank" rel="noreferrer"><ExternalLink size={14} /> 구글맵에서 열기</a>
          <a className="btn" href={mapsDir} target="_blank" rel="noreferrer"><Navigation size={14} /> 길찾기</a>
        </div>
        <div className="card spot-access small">
          <b>가는 법</b>
          <div className="muted">{spot.access.how}</div>
          {near && <div className="xs faint">일정상 가장 가까운 곳: DAY {near.day} {near.name} · 직선 약 {nearKm}</div>}
        </div>
      </section>

      <div className="spot-pn">
        <Link to={`/info/spots/${prev.id}`} state={state}><ChevronLeft size={16} /> {prev.name}</Link>
        <Link to={`/info/spots/${next.id}`} state={state}>{next.name} <ChevronRight size={16} /></Link>
      </div>

      <section className="spot-sec">
        <h2>비슷한 여행지</h2>
        <div className="spot-sim">
          {similar.map((s) => (
            <Link key={s.id} to={`/info/spots/${s.id}`} state={state}>
              <SpotThumb s={s} className="spot-sim-img" />
              <span>{s.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {view > 0 && <Viewer spot={spot} count={count} index={view} onClose={() => setView(0)} onGo={setView} />}
    </div>
  );
}
