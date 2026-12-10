import { useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { InfoBackLink } from '../components/InfoBackLink';
import { Clock, Compass, Search, TrainFront, X } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import {
  DURATION_LABEL, KIND_LABEL, RANGE_LABEL, SEASON_LABEL, spotImageCount, spotImg, spots,
  type Spot, type SpotDuration, type SpotKind, type SpotRange, type SpotSeason,
} from '../data/spots';

type Sort = 'rec' | 'near';
const norm = (s: string) => s.toLowerCase().replace(/[\s'’·.-]/g, '');

export function SpotThumb({ s, className }: { s: Spot; className?: string }) {
  return spotImageCount(s.id) > 0 ? (
    <img className={className} src={spotImg(s.id, 1)} alt={s.name} loading="lazy" />
  ) : (
    <div className={`spot-noimg ${className ?? ''}`}><Compass size={26} /></div>
  );
}

function Chip<T extends string>({ cur, val, label, on }: { cur: T | 'all'; val: T | 'all'; label: string; on: (v: T | 'all') => void }) {
  return <button className={`chip${cur === val ? ' active' : ''}`} onClick={() => on(val)}>{label}</button>;
}

export function SpotsPage() {
  const [sp, setSp] = useSearchParams();
  const { state } = useLocation();
  const q = sp.get('q') ?? '';
  const kind = (sp.get('kind') ?? 'all') as SpotKind | 'all';
  const range = (sp.get('range') ?? 'all') as SpotRange | 'all';
  const dur = (sp.get('dur') ?? 'all') as SpotDuration | 'all';
  const season = (sp.get('season') ?? 'all') as SpotSeason | 'all';
  const sort = (sp.get('sort') ?? 'rec') as Sort;

  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (!v || v === 'all' || (k === 'sort' && v === 'rec')) n.delete(k);
    else n.set(k, v);
    setSp(n, { replace: true, state });
  };

  const list = useMemo(() => {
    const nq = norm(q);
    return spots
      .filter((s) => kind === 'all' || s.kind === kind)
      .filter((s) => range === 'all' || s.range === range)
      .filter((s) => dur === 'all' || s.duration === dur)
      .filter((s) => season === 'all' || s.best.includes(season))
      .filter((s) => !nq || norm([s.name, s.nameJa, s.area, s.summary, KIND_LABEL[s.kind], ...s.tags].join(' ')).includes(nq))
      .sort((a, b) => (sort === 'near' ? a.access.minutes - b.access.minutes : 0));
  }, [q, kind, range, dur, season, sort]);

  const filtered = q || kind !== 'all' || range !== 'all' || dur !== 'all' || season !== 'all';
  const reset = () => setSp(new URLSearchParams(), { replace: true, state });
  const shorts = list.filter((s) => spotImageCount(s.id) > 0);

  return (
    <div className="page">
      <div>
        <InfoBackLink />
        <h1 className="page-title">일정 밖 추천 여행지</h1>
        <p className="page-sub">시내 · 근교 당일치기 {spots.length}곳 · 일정에 아직 없는 곳들</p>
      </div>

      {shorts.length > 0 && (
        <Swiper className="spot-shorts" slidesPerView="auto" spaceBetween={10} data-no-ptr>
          {shorts.map((s) => (
            <SwiperSlide key={s.id} className="spot-short">
              <Link to={`/info/spots/${s.id}`} state={state}>
                <img src={spotImg(s.id, 1)} alt={s.name} loading="lazy" />
                <span className="spot-short-badges">
                  <b>{KIND_LABEL[s.kind]}</b>
                  <b>{s.range === 'daytrip' ? '근교' : '시내'}</b>
                </span>
                <span className="spot-short-body">
                  <span className="spot-short-name">{s.name}</span>
                  <span className="spot-short-sum">{s.summary}</span>
                  <span className="spot-short-meta"><TrainFront size={12} /> {s.access.minutes}분 · {s.durationText}</span>
                </span>
              </Link>
            </SwiperSlide>
          ))}
        </Swiper>
      )}

      <label className="whisky-search">
        <Search size={16} className="faint" />
        <input value={q} onChange={(e) => set('q', e.target.value)} placeholder="이름·지역·태그 (예: 온천, 야경, 다자이후)" aria-label="여행지 검색" />
        {q && <button onClick={() => set('q', '')} aria-label="검색어 지우기"><X size={15} /></button>}
      </label>

      <div className="stack" style={{ gap: 8 }}>
        <div className="chips" data-no-ptr>
          <Chip<SpotKind> cur={kind} val="all" label="전체" on={(v) => set('kind', v)} />
          {(Object.keys(KIND_LABEL) as SpotKind[]).map((k) => <Chip<SpotKind> key={k} cur={kind} val={k} label={KIND_LABEL[k]} on={(v) => set('kind', v)} />)}
        </div>
        <div className="chips" data-no-ptr>
          <Chip<SpotRange> cur={range} val="all" label="거리 전체" on={(v) => set('range', v)} />
          {(Object.keys(RANGE_LABEL) as SpotRange[]).map((k) => <Chip<SpotRange> key={k} cur={range} val={k} label={RANGE_LABEL[k]} on={(v) => set('range', v)} />)}
          <span className="spot-chip-gap" />
          <Chip<SpotDuration> cur={dur} val="all" label="시간 전체" on={(v) => set('dur', v)} />
          {(Object.keys(DURATION_LABEL) as SpotDuration[]).map((k) => <Chip<SpotDuration> key={k} cur={dur} val={k} label={DURATION_LABEL[k]} on={(v) => set('dur', v)} />)}
        </div>
        <div className="chips" data-no-ptr>
          <Chip<SpotSeason> cur={season} val="all" label="분위기 전체" on={(v) => set('season', v)} />
          {(Object.keys(SEASON_LABEL) as SpotSeason[]).map((k) => <Chip<SpotSeason> key={k} cur={season} val={k} label={SEASON_LABEL[k]} on={(v) => set('season', v)} />)}
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="xs faint">{list.length}곳</span>
          <div className="seg">
            <button className={sort === 'rec' ? 'on' : ''} onClick={() => set('sort', 'rec')}>추천순</button>
            <button className={sort === 'near' ? 'on' : ''} onClick={() => set('sort', 'near')}>가까운 순</button>
          </div>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div className="small muted">조건에 맞는 여행지가 없어요</div>
          <button className="btn" onClick={reset}>필터 초기화</button>
        </div>
      ) : (
        <div className="stack" style={{ gap: 12 }}>
          {list.map((s) => (
            <Link key={s.id} to={`/info/spots/${s.id}`} state={state} className="card spot-card">
              <SpotThumb s={s} className="spot-card-img" />
              <div className="spot-card-body">
                <div className="spot-card-tags xs">
                  <span>{KIND_LABEL[s.kind]}</span>
                  <span>{s.area}</span>
                  {s.range === 'daytrip' && <span className="trip">근교</span>}
                </div>
                <div className="spot-card-name">{s.name}</div>
                <div className="xs muted spot-card-sum">{s.summary}</div>
                <div className="xs faint spot-card-meta"><TrainFront size={12} /> 하카타역에서 약 {s.access.minutes}분 <Clock size={12} /> {s.durationText}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
      {filtered && list.length > 0 && <button className="btn" style={{ alignSelf: 'center' }} onClick={reset}>필터 초기화</button>}
    </div>
  );
}
