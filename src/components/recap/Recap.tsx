import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, LockKeyhole, MapPin, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { AuthGate } from '../AuthGate';
import { apiFetch } from '../../lib/api';
import { usePhotos, type Photo } from '../../lib/photos';
import { useWallet } from '../../lib/wallet';
import { makeRecap, recapOpensAt, type RecapSlide } from '../../lib/recap';
import { fetchPhotoLikes, type PhotoLike } from '../../lib/photoLikes';
import { trip } from '../../data/trip';
import type { Place } from '../../data/types';
import sky from '../../assets/hero/fukuoka-sky.webp';
import './recap.css';

const DURATION = 4500;

export function RecapEntry() {
  const opens = recapOpensAt();
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (opens == null || now >= opens) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(opens - now + 50, 60_000));
    const refresh = () => setNow(Date.now());
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [opens, now]);
  const available = opens !== null && now >= opens;
  const openingLabel = opens === null ? null : new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(opens);
  return <>
    <button className={`recap-card${available ? '' : ' recap-card--locked'}`} onClick={() => setOpen(true)} disabled={!available}>
      <span className="recap-card-icon"><Sparkles size={22} /></span>
      <span className="recap-card-copy"><span>OUR FUKUOKA STORY</span><strong>우리의 여행 리캡</strong>{available
        ? <small>함께한 순간을 다시 만나보세요</small>
        : <><small>귀국 항공편 출발 3시간 전부터 볼 수 있어요</small><small className="recap-card-opening">{openingLabel ? `${openingLabel} 공개` : '귀국 항공편을 확인하면 공개 시간이 표시돼요'}</small></>}</span>
      <span className="recap-card-play" aria-hidden="true">{available ? <Play size={18} fill="currentColor" /> : <LockKeyhole size={18} />}</span>
    </button>
    {open && <RecapDialog onClose={() => setOpen(false)} />}
  </>;
}

function RecapDialog({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const dialog = document.querySelector<HTMLElement>('.recap-overlay');
      const controls = Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), a[href]') ?? []);
      if (!controls.length) return;
      if (e.shiftKey && document.activeElement === controls[0]) { e.preventDefault(); controls[controls.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === controls[controls.length - 1]) { e.preventDefault(); controls[0].focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', key); previouslyFocused?.focus(); };
  }, [onClose]);
  return createPortal(<div className="recap-overlay" role="dialog" aria-modal="true" aria-label="여행 리캡" data-no-ptr>
    <button ref={closeRef} className="recap-close" onClick={onClose} aria-label="리캡 닫기"><X size={21} /></button>
    <AuthGate><RecapLoader /></AuthGate>
  </div>, document.body);
}

function RecapLoader() {
  const cachedPhotos = usePhotos();
  const cacheRef = useRef(cachedPhotos);
  cacheRef.current = cachedPhotos;
  const wallet = useWallet(true);
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [reactions, setReactions] = useState<PhotoLike[]>([]);
  const [photoDone, setPhotoDone] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setPhotoDone(false);
    Promise.allSettled([apiFetch<{ photos: Photo[] }>('/photos'), fetchPhotoLikes()]).then(([photoResult, reactionResult]) => {
      if (!active) return;
      setPhotos(photoResult.status === 'fulfilled' ? photoResult.value.photos : cacheRef.current);
      setReactions(reactionResult.status === 'fulfilled' ? reactionResult.value : []);
      setPhotoError(photoResult.status === 'rejected' || reactionResult.status === 'rejected');
      setPhotoDone(true);
    });
    return () => { active = false; };
    // Snapshot the available cache at the start of each request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);
  if (!photoDone || !wallet.ready) return <div className="recap-loading"><span className="spinner" /> 여행의 순간을 모으고 있어요</div>;
  return <RecapPlayer key={attempt} initialSlides={makeRecap(photos ?? [], wallet.expenses, wallet.pending > 0, reactions)}
    incomplete={photoError || !!wallet.error} pending={wallet.pending > 0} onRetry={() => { void wallet.reload().then(() => setAttempt((n) => n + 1)); }} />;
}

function RouteArt({ places }: { places: Place[] }) {
  if (!places.length) return <div className="recap-route-empty">오늘의 일정을 따라</div>;
  const minX = Math.min(...places.map((p) => p.lng)), maxX = Math.max(...places.map((p) => p.lng));
  const minY = Math.min(...places.map((p) => p.lat)), maxY = Math.max(...places.map((p) => p.lat));
  const points = places.map((p) => ({ x: 24 + ((p.lng - minX) / (maxX - minX || 1)) * 252, y: 164 - ((p.lat - minY) / (maxY - minY || 1)) * 134 }));
  return <div className="recap-route-art" aria-label={`계획 경로: ${places.map((p) => p.name).join(', ')}`}>
    <svg viewBox="0 0 300 190" aria-hidden="true">
      <path className="recap-route-line" d={points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ')} />
      {points.map((p, i) => <g key={`${places[i].id}-${i}`}><circle cx={p.x} cy={p.y} r="8" className="recap-route-halo" /><circle cx={p.x} cy={p.y} r="4" className="recap-route-dot" /></g>)}
    </svg>
    <div className="recap-route-tag"><MapPin size={13} /> 일정에 등록된 계획 경로</div>
  </div>;
}

function RecapPlayer({ initialSlides, incomplete: initialIncomplete, pending: initialPending, onRetry }: { initialSlides: RecapSlide[]; incomplete: boolean; pending: boolean; onRetry: () => void }) {
  const [{ slides, incomplete, pending }] = useState(() => ({ slides: initialSlides, incomplete: initialIncomplete, pending: initialPending }));
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hidden, setHidden] = useState(document.hidden);
  const [broken, setBroken] = useState<string[]>([]);
  const slide = slides[index];
  useEffect(() => {
    if ((slide.type === 'photo' || slide.type === 'favorite') && broken.includes(slide.photo.id)) { setIndex((i) => Math.min(i + 1, slides.length - 1)); setElapsed(0); }
  }, [slide, broken, slides.length]);
  useEffect(() => {
    const change = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  useEffect(() => {
    if (paused || hidden || slide.type === 'end') return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      setElapsed((n) => n + now - previous);
      previous = now;
    }, 100);
    return () => window.clearInterval(timer);
  }, [paused, hidden, index, slide.type]);
  useEffect(() => { if (elapsed >= DURATION) { setIndex((i) => Math.min(i + 1, slides.length - 1)); setElapsed(0); } }, [elapsed, slides.length]);
  const move = (direction: number) => { setIndex((i) => Math.max(0, Math.min(slides.length - 1, i + direction))); setElapsed(0); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab') setPaused(true);
      if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [slides.length]);
  const restart = () => { setIndex(0); setElapsed(0); setPaused(false); };
  return <div className="recap-player">
    <div className="recap-progress" aria-label={`${index + 1} / ${slides.length} 장면`}>
      {slides.map((_, i) => <span key={i}><i style={{ transform: `scaleX(${i < index || (i === index && slide.type === 'end') ? 1 : i === index ? Math.min(elapsed / DURATION, 1) : 0})` }} /></span>)}
    </div>
    <div className="recap-top"><span>FUKUOKA <b>✦</b> OUR STORY</span><button className="recap-control" onClick={() => setPaused(!paused)} aria-label={paused ? '재생' : '일시정지'}>{paused ? <Play size={19} /> : <Pause size={19} />}</button></div>
    {(incomplete || pending) && <div className="recap-notice" role="status">{incomplete ? '일부 기록을 불러오지 못해 확인 가능한 내용으로 보여드려요.' : '동기화 대기 중인 지출이 포함되어 있어요.'}{incomplete && <button onClick={onRetry}>다시 시도</button>}</div>}
    <div className={`recap-stage${paused || hidden ? ' is-paused' : ''}`} key={index}>
      {slide.type === 'intro' && <><img className="recap-cover" src={sky} alt="" /><div className="recap-shade" /><div className="recap-intro"><span>{trip.startDate.slice(0, 4)} · FUKUOKA</span><h1>우리의 여행,<br /><em>다시 여기서.</em></h1><p>함께 걷고 웃었던 순간을<br />천천히 다시 만나볼까요?</p><div className="recap-members">{trip.members.join(' · ')}</div></div></>}
      {slide.type === 'day' && <div className="recap-day"><span className="recap-eyebrow">CHAPTER 0{slide.day.day} / {slide.day.date.replace(/-/g, '.')}</span><h2>{slide.day.title}</h2><p>{slide.day.theme}</p><RouteArt places={slide.places} /><div className="recap-places">{slide.places.slice(0, 5).map((p) => p.name).join('  ·  ')}</div></div>}
      {slide.type === 'photo' && <><div className="recap-photo-bg" />{!broken.includes(slide.photo.id) && <img className="recap-photo" src={slide.photo.thumbUrl} alt={slide.photo.caption || `${slide.day.day}일차 여행 사진`} onError={() => { setBroken((items) => [...items, slide.photo.id]); move(1); }} />}<div className="recap-photo-copy"><span>DAY 0{slide.day.day} · OUR MOMENTS</span><h2>{slide.photo.caption || slide.photo.locationName || '그날의 한 장면'}</h2><p>{slide.photo.takenAt?.slice(0, 10).replace(/-/g, '.') || slide.day.date.replace(/-/g, '.')}</p></div></>}
      {slide.type === 'favorite' && <><div className="recap-photo-bg" />{!broken.includes(slide.photo.id) && <img className="recap-photo" src={slide.photo.thumbUrl} alt={slide.photo.caption || '가장 많은 반응을 받은 사진'} onError={() => { setBroken((items) => [...items, slide.photo.id]); move(1); }} />}<div className="recap-photo-copy"><span>OUR FAVORITE MOMENT</span><h2>우리의 마음이<br />모인 순간</h2><p>좋아요 {slide.count} · 댓글 {slide.commentCount}</p>{slide.photo.caption && <p>{slide.photo.caption}</p>}</div></>}
      {slide.type === 'expenses' && <div className="recap-spend"><span className="recap-eyebrow">THE JOURNEY IN NUMBERS</span><h2>함께 만든<br />여행의 기록</h2><p>사전 정산을 포함한 전체 지출</p><div className="recap-money"><div><small>JAPANESE YEN</small><strong>¥{slide.yen.toLocaleString('ja-JP')}</strong></div><div><small>KOREAN WON</small><strong>₩{slide.won.toLocaleString('ko-KR')}</strong></div></div>{slide.pending && <p className="recap-pending">이 기기의 동기화 대기 지출이 포함되어 있어요.</p>}</div>}
      {slide.type === 'end' && <div className="recap-end"><Sparkles size={36} /><span>UNTIL OUR NEXT JOURNEY</span><h2>함께여서<br />더 특별했어.</h2><p>우리의 후쿠오카, 오래 기억하자.</p><button onClick={restart}><RotateCcw size={16} /> 다시 보기</button></div>}
    </div>
    <div className="recap-navigation"><button onClick={() => move(-1)} disabled={index === 0} aria-label="이전 장면"><ArrowLeft size={20} /></button><span>{String(index + 1).padStart(2, '0')} <i>/</i> {String(slides.length).padStart(2, '0')}</span><button onClick={() => move(1)} disabled={index === slides.length - 1} aria-label="다음 장면"><ArrowRight size={20} /></button></div>
    <div className="recap-tap-zones" aria-hidden="true"><div onClick={() => move(-1)} /><div onClick={() => move(1)} /></div>
  </div>;
}
