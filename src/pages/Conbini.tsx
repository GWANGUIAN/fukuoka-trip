import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ExternalLink, Play, Search, Store, ThumbsUp, Utensils, X } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { Modal } from '../components/Modal';
import { useYenRate } from '../lib/rate';
import { CATEGORY_LABEL, CHAIN_LABEL, items, videos, type Chain, type ConbiniCategory, type ConbiniItem, type ConbiniVideo } from '../data/conbini';

type Sort = 'mentions' | 'price';
const CHAINS: Chain[] = ['seven', 'lawson', 'familymart', 'any'];

const yen = (n: number) => `¥${n.toLocaleString('ja-JP')}`;
const won = (w: number) => `${Math.round(w / 100) * 100}원`;
const norm = (s: string) => s.toLowerCase().replace(/[\s'’·.-]/g, '');
const asset = (f: string) => `${import.meta.env.BASE_URL}conbini/${f}`;
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const videoById = (id: string) => videos.find((v) => v.id === id);

function ChainLogo({ chain, height = 16 }: { chain: Chain; height?: number }) {
  if (chain === 'any') return <Store size={height} aria-label={CHAIN_LABEL.any} />;
  return <img className="cv-logo" src={asset(`logo-${chain}.svg`)} alt={CHAIN_LABEL[chain]} style={{ height }} />;
}

function Photo({ it, big }: { it: ConbiniItem; big?: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`cv-img${big ? ' big' : ''}`}>
      {broken ? <Utensils size={big ? 40 : 22} /> : <img src={asset(`${it.id}.webp`)} alt={it.name} loading="lazy" onError={() => setBroken(true)} />}
    </div>
  );
}

function VideoPlayer({ id, start }: { id: string; start: number }) {
  return (
    <div className="cv-player">
      <iframe
        key={`${id}-${start}`}
        src={`https://www.youtube-nocookie.com/embed/${id}?start=${start}&rel=0&playsinline=1`}
        title="유튜브 영상"
        loading="lazy"
        allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}

function VideoSheet({ video, start: start0, onClose }: { video: ConbiniVideo; start: number; onClose: () => void }) {
  const [start, setStart] = useState(start0);
  return (
    <Modal title={video.title} onClose={onClose}>
      <div className="stack">
        <VideoPlayer id={video.id} start={start} />
        <div className="xs muted">{video.channel}{video.note ? ` · ${video.note}` : ''}</div>
        {video.chapters && (
          <div className="chips wrap">
            {video.chapters.map((c) => (
              <button key={c.t} className={`chip${start === c.t ? ' active' : ''}`} onClick={() => setStart(c.t)}>
                {mmss(c.t)} {c.label}
              </button>
            ))}
          </div>
        )}
        <a className="btn big" href={`https://www.youtube.com/watch?v=${video.id}&t=${start}s`} target="_blank" rel="noreferrer">
          <ExternalLink size={14} /> 유튜브에서 열기
        </a>
      </div>
    </Modal>
  );
}

export function ConbiniPage() {
  const { rate } = useYenRate();
  const [q, setQ] = useState('');
  const [chain, setChain] = useState<Chain | 'all'>('all');
  const [cat, setCat] = useState<ConbiniCategory | 'all'>('all');
  const [sort, setSort] = useState<Sort>('mentions');
  const [open, setOpen] = useState<ConbiniItem | null>(null);
  const [vid, setVid] = useState<{ video: ConbiniVideo; start: number } | null>(null);

  const chainItems = useMemo(() => items.filter((i) => chain === 'all' || i.chain === chain), [chain]);
  const catCounts = useMemo(() => {
    const m: Partial<Record<ConbiniCategory, number>> = {};
    for (const i of chainItems) m[i.category] = (m[i.category] ?? 0) + 1;
    return m;
  }, [chainItems]);

  const list = useMemo(() => {
    const nq = norm(q);
    return chainItems
      .filter((i) => cat === 'all' || i.category === cat)
      .filter((i) => !nq || norm([i.name, i.nameJa, CHAIN_LABEL[i.chain], CATEGORY_LABEL[i.category], ...(i.tags ?? [])].join(' ')).includes(nq))
      .sort((a, b) => (sort === 'price' ? a.priceYen - b.priceYen : b.mentions - a.mentions || a.priceYen - b.priceYen));
  }, [chainItems, q, cat, sort]);

  const reset = () => {
    setQ('');
    setChain('all');
    setCat('all');
  };

  const openVideo = (id: string, start: number) => {
    const video = videoById(id);
    if (video) setVid({ video, start });
  };

  return (
    <div className="page">
      <div>
        <Link to="/info" className="back-link"><ChevronLeft size={16} /> 정보</Link>
        <h1 className="page-title">편의점 추천 상품</h1>
        <p className="page-sub">유튜브·여행 후기 기반 {items.length}개</p>
      </div>

      <div className="stack" style={{ gap: 8 }}>
        <div className="section-title" style={{ margin: 0 }}>추천 영상</div>
        <div data-no-ptr>
          <Swiper className="cv-videos" slidesPerView="auto" slidesPerGroup={1} speed={300} threshold={5} spaceBetween={10} slidesOffsetBefore={16} slidesOffsetAfter={16}>
            {videos.map((v) => (
              <SwiperSlide key={v.id} className="cv-slide">
                <button className="cv-video" onClick={() => openVideo(v.id, 0)}>
                  <span className="cv-thumb">
                    <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" />
                    <span className="cv-play"><Play size={16} fill="currentColor" /></span>
                  </span>
                  <span className="cv-video-title">{v.title}</span>
                  <span className="xs faint">{v.channel}</span>
                </button>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>

      <label className="whisky-search">
        <Search size={16} className="faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="상품·태그 검색 (예: 푸딩, 명란, 겨울)" aria-label="편의점 상품 검색" />
        {q && (
          <button onClick={() => setQ('')} aria-label="검색어 지우기"><X size={15} /></button>
        )}
      </label>

      <div className="stack" style={{ gap: 8 }}>
        <div className="chips" data-no-ptr>
          <button className={`chip${chain === 'all' ? ' active' : ''}`} onClick={() => { setChain('all'); setCat('all'); }}>전체 {items.length}</button>
          {CHAINS.map((c) => (
            <button key={c} className={`chip cv-chain-chip${chain === c ? ' active' : ''}`} onClick={() => { setChain(c); setCat('all'); }} aria-label={CHAIN_LABEL[c]}>
              <span className="cv-chip-logo"><ChainLogo chain={c} height={14} /></span>
              {c === 'any' && CHAIN_LABEL.any} {items.filter((i) => i.chain === c).length}
            </button>
          ))}
        </div>
        <div className="chips" data-no-ptr>
          <button className={`chip${cat === 'all' ? ' active' : ''}`} onClick={() => setCat('all')}>모든 종류</button>
          {(Object.keys(CATEGORY_LABEL) as ConbiniCategory[]).filter((c) => catCounts[c]).map((c) => (
            <button key={c} className={`chip${cat === c ? ' active' : ''}`} onClick={() => setCat(c)}>
              {CATEGORY_LABEL[c]} {catCounts[c]}
            </button>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="xs faint">{list.length}개</span>
          <div className="seg">
            <button className={sort === 'mentions' ? 'on' : ''} onClick={() => setSort('mentions')}>추천순</button>
            <button className={sort === 'price' ? 'on' : ''} onClick={() => setSort('price')}>낮은 가격순</button>
          </div>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="card stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div className="small muted">조건에 맞는 상품이 없어요</div>
          <button className="btn" onClick={reset}>필터 초기화</button>
        </div>
      ) : (
        <div className="card list">
          {list.map((it) => (
            <button key={it.id} className="list-row whisky-row" onClick={() => setOpen(it)}>
              <Photo it={it} />
              <div className="whisky-body">
                <div className="row" style={{ gap: 6 }}>
                  <span className="cv-chip-logo sm"><ChainLogo chain={it.chain} height={12} /></span>
                  <span className="xs faint">{it.chain === 'any' ? CHAIN_LABEL.any : CHAIN_LABEL[it.chain]} · {CATEGORY_LABEL[it.category]}</span>
                </div>
                <div className="whisky-name">{it.name}</div>
                <div className="whisky-price">
                  ≈{yen(it.priceYen)} <span className="faint">({won(it.priceYen * rate)})</span>
                </div>
                <div className="xs muted whisky-why">{it.review}</div>
                <div className="row xs" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <span className="whisky-tag rec"><ThumbsUp size={11} /> {it.mentions}</span>
                  {it.video && <span className="whisky-tag"><Play size={10} fill="currentColor" /> 영상</span>}
                  {it.tags?.slice(0, 2).map((t) => <span key={t} className="whisky-tag">{t}</span>)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="card small muted">
        가격은 세금 포함 대략값이고 매장·시기에 따라 달라요. 1월엔 오뎅·멜티키스처럼 겨울 한정 상품이 많아요. 체인 로고는 각 회사의 상표입니다.
      </div>

      {open && (
        <Modal title={open.name} onClose={() => setOpen(null)}>
          <div className="stack">
            <Photo it={open} big />
            <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
              <ChainLogo chain={open.chain} height={18} />
              <span className="small muted">{open.nameJa}</span>
            </div>
            <dl className="kv-grid">
              <div><dt>가격</dt><dd>≈{yen(open.priceYen)} ({won(open.priceYen * rate)})</dd></div>
              <div><dt>편의점</dt><dd>{open.chain === 'any' ? '세븐·로손·패밀리마트 어디서나' : CHAIN_LABEL[open.chain]}</dd></div>
              <div><dt>종류</dt><dd>{CATEGORY_LABEL[open.category]}</dd></div>
              <div><dt>추천</dt><dd>{open.mentions}곳에서 추천</dd></div>
            </dl>
            <div className="small">{open.review}</div>
            {open.video && videoById(open.video.id) && (
              <div className="stack" style={{ gap: 6 }}>
                <div className="xs faint">{videoById(open.video.id)!.channel} · {mmss(open.video.t)}부터 재생</div>
                <VideoPlayer id={open.video.id} start={open.video.t} />
              </div>
            )}
            <a className="btn big" href={`https://www.google.com/search?q=${encodeURIComponent(open.nameJa)}`} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Google에서 검색
            </a>
          </div>
        </Modal>
      )}

      {vid && <VideoSheet video={vid.video} start={vid.start} onClose={() => setVid(null)} />}
    </div>
  );
}
