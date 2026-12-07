import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ExternalLink, Search, ThumbsUp, Wine, X } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useLocalStorage } from '../lib/storage';
import { WHISKY_CATEGORY_LABEL, WHISKY_SOURCE, whiskies, type Whisky, type WhiskyCategory } from '../data/whiskies';

const PRICE_BANDS = [
  { id: 'all', label: '전체', min: 0, max: Infinity },
  { id: 'u5', label: '~¥5천', min: 0, max: 5000 },
  { id: '5-10', label: '¥5천–1만', min: 5000, max: 10000 },
  { id: '10-20', label: '¥1–2만', min: 10000, max: 20000 },
  { id: '20+', label: '¥2만+', min: 20000, max: Infinity },
] as const;
type BandId = (typeof PRICE_BANDS)[number]['id'];
type Sort = 'mentions' | 'price';

const yen = (n: number) => `¥${n.toLocaleString('ja-JP')}`;
const manwon = (won: number) => (won >= 10000 ? `${Math.round(won / 1000) / 10}만원` : `${Math.round(won / 100) * 100}원`);
const norm = (s: string) => s.toLowerCase().replace(/[\s'’·.-]/g, '');
const imgSrc = (id: string) => `${import.meta.env.BASE_URL}whisky/${id}.webp`;

function Bottle({ w, big }: { w: Whisky; big?: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`whisky-img${big ? ' big' : ''}`}>
      {broken ? <Wine size={big ? 40 : 22} /> : <img src={imgSrc(w.id)} alt={w.name} loading="lazy" onError={() => setBroken(true)} />}
    </div>
  );
}

export function WhiskyPage() {
  const [rate] = useLocalStorage<number>('fk-rate', 9.3);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<WhiskyCategory | 'all'>('all');
  const [band, setBand] = useState<BandId>('all');
  const [sort, setSort] = useState<Sort>('mentions');
  const [open, setOpen] = useState<Whisky | null>(null);

  const catCounts = useMemo(() => {
    const m: Partial<Record<WhiskyCategory, number>> = {};
    for (const w of whiskies) m[w.category] = (m[w.category] ?? 0) + 1;
    return m;
  }, []);

  const list = useMemo(() => {
    const nq = norm(q);
    const b = PRICE_BANDS.find((x) => x.id === band)!;
    return whiskies
      .filter((w) => cat === 'all' || w.category === cat)
      .filter((w) => w.priceYen >= b.min && w.priceYen < b.max)
      .filter((w) => !nq || norm([w.name, w.nameEn, w.nameJa, w.brand, w.category, WHISKY_CATEGORY_LABEL[w.category], ...(w.tags ?? [])].join(' ')).includes(nq))
      .sort((a, b2) => (sort === 'price' ? a.priceYen - b2.priceYen : b2.mentions - a.mentions || a.priceYen - b2.priceYen));
  }, [q, cat, band, sort]);

  const reset = () => {
    setQ('');
    setCat('all');
    setBand('all');
  };

  return (
    <div className="page">
      <div>
        <Link to="/info" className="back-link"><ChevronLeft size={16} /> 정보</Link>
        <h1 className="page-title">일본에서 사올 위스키</h1>
        <p className="page-sub">위스키갤 추천 {whiskies.length}개 · 가격은 대략값</p>
      </div>

      <label className="whisky-search">
        <Search size={16} className="faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름·브랜드·태그 (예: 히비키, 셰리, bourbon)" aria-label="위스키 검색" />
        {q && (
          <button onClick={() => setQ('')} aria-label="검색어 지우기"><X size={15} /></button>
        )}
      </label>

      <div className="stack" style={{ gap: 8 }}>
        <div className="chips" data-no-ptr>
          <button className={`chip${cat === 'all' ? ' active' : ''}`} onClick={() => setCat('all')}>전체 {whiskies.length}</button>
          {(Object.keys(WHISKY_CATEGORY_LABEL) as WhiskyCategory[]).map((c) => (
            <button key={c} className={`chip${cat === c ? ' active' : ''}`} onClick={() => setCat(c)}>
              {WHISKY_CATEGORY_LABEL[c]} {catCounts[c] ?? 0}
            </button>
          ))}
        </div>
        <div className="chips" data-no-ptr>
          {PRICE_BANDS.map((b) => (
            <button key={b.id} className={`chip${band === b.id ? ' active' : ''}`} onClick={() => setBand(b.id)}>{b.label}</button>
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
          <div className="small muted">조건에 맞는 위스키가 없어요</div>
          <button className="btn" onClick={reset}>필터 초기화</button>
        </div>
      ) : (
        <div className="card list">
          {list.map((w) => (
            <button key={w.id} className="list-row whisky-row" onClick={() => setOpen(w)}>
              <Bottle w={w} />
              <div className="whisky-body">
                <div className="whisky-name">{w.name}</div>
                <div className="xs faint">
                  {WHISKY_CATEGORY_LABEL[w.category]}
                  {w.abv ? ` · ${w.abv}%` : ''}
                  {w.volumeMl ? ` · ${w.volumeMl}ml` : ''}
                </div>
                <div className="whisky-price">
                  ≈{yen(w.priceYen)} <span className="faint">({manwon(w.priceYen * rate)})</span>
                </div>
                <div className="xs muted whisky-why">{w.why}</div>
                <div className="row xs" style={{ gap: 6, flexWrap: 'wrap' }}>
                  {w.added ? (
                    <span className="whisky-tag added">직접 추가</span>
                  ) : (
                    <span className="whisky-tag rec"><ThumbsUp size={11} /> {w.mentions}</span>
                  )}
                  {w.tags?.slice(0, 3).map((t) => <span key={t} className="whisky-tag">{t}</span>)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="card small muted stack">
        <div>
          면세 한도: 1인 <b>술 2병 · 합계 2L · $400 이하</b>. 넘으면 정보 탭 <b>입국 관세 계산기</b>로 확인하세요.
        </div>
        <div className="xs faint">
          출처: {WHISKY_SOURCE.label} ({WHISKY_SOURCE.period}). 👍 = 추천한 글 수. 가격은 댓글·일본 판매처 기준 대략값이라 매장마다 다를 수 있어요.
        </div>
      </div>

      {open && (
        <Modal title={open.name} onClose={() => setOpen(null)}>
          <div className="stack">
            <Bottle w={open} big />
            <div className="small muted" style={{ textAlign: 'center' }}>
              {open.nameEn}
              {open.nameJa && <><br />{open.nameJa}</>}
            </div>
            <dl className="kv-grid">
              <div><dt>가격</dt><dd>≈{yen(open.priceYen)} ({manwon(open.priceYen * rate)})</dd></div>
              {open.priceNote && <div><dt>가격 메모</dt><dd>{open.priceNote}</dd></div>}
              {open.where && <div><dt>구매처</dt><dd>{open.where}</dd></div>}
              <div><dt>종류</dt><dd>{WHISKY_CATEGORY_LABEL[open.category]}{open.brand ? ` · ${open.brand}` : ''}{open.abv ? ` · ${open.abv}%` : ''}{open.volumeMl ? ` · ${open.volumeMl}ml` : ''}</dd></div>
              <div><dt>추천</dt><dd>{open.added ? '직접 추가' : `${open.mentions}개 글에서 추천`}</dd></div>
            </dl>
            <div className="small">{open.why}</div>
            <a className="btn big" href={`https://www.google.com/search?q=${encodeURIComponent(open.nameJa ?? open.nameEn)}`} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Google에서 검색
            </a>
          </div>
        </Modal>
      )}
    </div>
  );
}
