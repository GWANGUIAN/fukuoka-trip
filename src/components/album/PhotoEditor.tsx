import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { places, placeMap } from '../../data/places';
import { MAPS_KEY } from '../../lib/maps';
import { updatePhoto, uploadPhotoEntries, type Photo, type UploadContext } from '../../lib/photos';

type Draft = UploadContext;
const blank = (ctx: UploadContext = {}): Draft => ({ ...ctx, caption: '', tags: [] });
const fromPhoto = (p: Photo): Draft => ({ placeId: p.placeId, caption: p.caption, tags: p.tags ?? [], locationName: p.locationName, locationSource: p.locationSource, googlePlaceId: p.googlePlaceId, latitude: p.latitude, longitude: p.longitude });

function PlaceSearch({ onSelect, coords }: { onSelect: (id: string, nearby: boolean) => void; coords: { lat: number; lng: number } | null }) {
  const lib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<google.maps.places.Place[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [nearbyResults, setNearbyResults] = useState(false);
  async function search(nearby = false) {
    if (!lib) { setError('장소 검색을 불러오지 못했어요. 직접 입력할 수 있어요.'); return; }
    setBusy(true); setError('');
    try {
      const response = nearby && coords
        ? await lib.Place.searchNearby({ fields: ['id', 'displayName', 'formattedAddress'], locationRestriction: { center: coords, radius: 500 }, maxResultCount: 10 })
        : await lib.Place.searchByText({ textQuery: query + ' 후쿠오카', fields: ['id', 'displayName', 'formattedAddress'], maxResultCount: 10, locationBias: { center: coords ?? { lat: 33.5902, lng: 130.408 }, radius: 30000 } });
      setNearbyResults(nearby); setResults(response.places);
      if (!response.places.length) setError('검색 결과가 없어요. 장소 이름을 직접 입력할 수 있어요.');
    } catch { setError('장소 검색에 실패했어요. API 설정을 확인하거나 직접 입력해 주세요.'); }
    finally { setBusy(false); }
  }
  return <div className="stack" style={{ gap: 8 }}>
    <div className="row"><input aria-label="장소 검색어" value={query} onChange={e => setQuery(e.target.value)} placeholder="가게나 장소 검색" /><button className="btn" disabled={busy || !query.trim()} onClick={() => void search()}>검색</button></div>
    {coords && <button className="btn" disabled={busy} onClick={() => void search(true)}>현재 위치 주변 검색</button>}
    {error && <span className="small" role="status">{error}</span>}
    {results.map(p => <button className="place-result" key={p.id} onClick={() => { onSelect(p.id, nearbyResults); setResults([]); setQuery(''); }}><b>{p.displayName}</b><span className="xs muted">{p.formattedAddress}</span></button>)}
    {results.length > 0 && <img className="google-attribution" src="https://maps.gstatic.com/mapfiles/api-3/images/google4.png" alt="Google Maps" />}
  </div>;
}

export function GooglePlaceName({ id }: { id: string }) {
  const lib = useMapsLibrary('places');
  const [name, setName] = useState('');
  useEffect(() => { let live = true; setName(''); if (lib) { const place = new lib.Place({ id }); place.fetchFields({ fields: ['displayName'] }).then(() => { if (live) setName(place.displayName ?? ''); }).catch(() => { if (live) setName('장소 정보 불러오기 실패'); }); } return () => { live = false; }; }, [id, lib]);
  return <>{name || '장소 불러오는 중…'}{name && <img className="google-attribution inline" src="https://maps.gstatic.com/mapfiles/api-3/images/google4.png" alt="Google Maps" />}</>;
}
export function GoogleName({ id }: { id: string }) { return MAPS_KEY ? <APIProvider apiKey={MAPS_KEY} language="ko" region="JP"><GooglePlaceName id={id} /></APIProvider> : <>Google 장소</>; }

function EditorFields({ value, onChange }: { value: Draft; onChange: (v: Draft) => void }) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(value.locationSource === 'gps' && value.latitude != null && value.longitude != null ? { lat: value.latitude, lng: value.longitude } : null);
  const [error, setError] = useState('');
  const [tagText, setTagText] = useState((value.tags ?? []).map(t => `#${t}`).join(' '));
  const set = (v: Partial<Draft>) => onChange({ ...value, ...v });
  const locate = () => {
    if (!navigator.geolocation) { setError('이 기기에서 위치를 사용할 수 없어요.'); return; }
    setError('현재 위치를 확인하고 있어요…');
    navigator.geolocation.getCurrentPosition(p => { const c = { lat: p.coords.latitude, lng: p.coords.longitude }; setCoords(c); set({ placeId: null, locationSource: 'gps', googlePlaceId: null, locationName: '', latitude: c.lat, longitude: c.lng }); setError('현재 위치를 가져왔어요. 장소 이름을 입력하거나 주변 장소를 선택하세요.'); }, () => setError('위치를 가져오지 못했어요. 권한을 확인하거나 장소를 직접 입력해 주세요.'), { enableHighAccuracy: true, timeout: 12000 });
  };
  return <div className="stack" style={{ gap: 12 }}>
    <label className="photo-label">앱에 있는 장소<select value={value.locationSource === 'existing' || (!value.locationSource && value.placeId) ? value.placeId ?? '' : ''} onChange={e => { const p = placeMap[e.target.value]; set({ placeId: p?.id ?? null, locationSource: p ? 'existing' : null, locationName: null, googlePlaceId: null, latitude: p?.lat ?? null, longitude: p?.lng ?? null }); }}><option value="">선택 안 함</option>{places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label className="photo-label">장소 이름 직접 입력<input value={value.locationSource === 'manual' || value.locationSource === 'gps' ? value.locationName ?? '' : ''} onChange={e => set({ placeId: null, locationSource: value.locationSource === 'gps' ? 'gps' : 'manual', locationName: e.target.value, googlePlaceId: null, latitude: value.locationSource === 'gps' ? value.latitude : null, longitude: value.locationSource === 'gps' ? value.longitude : null })} placeholder="예: 골목 카페" /></label>
    <button className="btn" onClick={locate}>현재 위치 가져오기</button>
    {error && <span className="xs muted" role="status">{error}</span>}
    {MAPS_KEY ? <APIProvider apiKey={MAPS_KEY} language="ko" region="JP"><PlaceSearch coords={coords} onSelect={(id, nearby) => set({ placeId: null, locationSource: nearby && coords ? 'gps' : 'google', googlePlaceId: id, locationName: null, latitude: nearby ? coords?.lat ?? null : null, longitude: nearby ? coords?.lng ?? null : null })} />{value.googlePlaceId && <div className="small">선택한 장소: <GooglePlaceName id={value.googlePlaceId} /></div>}</APIProvider> : <span className="xs muted">지도 키가 없어 검색을 사용할 수 없어요. 장소를 직접 입력할 수 있어요.</span>}
    <label className="photo-label">짧은 글<textarea maxLength={200} rows={3} value={value.caption ?? ''} onChange={e => set({ caption: e.target.value })} placeholder="이 순간을 기록해요" /></label>
    <label className="photo-label">해시태그<input value={tagText} onChange={e => { setTagText(e.target.value); set({ tags: e.target.value.split(/\s+/).map(t => t.replace(/^#+/, '')).filter(Boolean) }); }} placeholder="#여행 #카페 (띄어쓰기로 구분)" /></label>
  </div>;
}

export function PhotoEditor({ files, ctx, photo, onClose }: { files?: File[]; ctx?: UploadContext; photo?: Photo; onClose: () => void }) {
  const [common, setCommon] = useState<Draft>(() => photo ? fromPhoto(photo) : blank(ctx));
  const [drafts, setDrafts] = useState<Draft[]>(() => (files ?? []).map(() => blank(ctx)));
  const [selected, setSelected] = useState(-1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const updateCommon = (value: Draft) => { setCommon(value); setDrafts(old => old.map(d => ({ ...d, ...value }))); };
  const save = async () => {
    const values = photo ? [common] : drafts;
    if (values.some(d => d.locationSource === 'gps' && !d.googlePlaceId && !d.locationName?.trim())) { setError('현재 위치에 표시할 장소 이름을 입력하거나 주변 장소를 선택해 주세요.'); return; }
    setError('');
    if (photo) { setBusy(true); try { await updatePhoto(photo.id, common); onClose(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
    else if (files) { uploadPhotoEntries(files.map((file, i) => ({ file, ctx: drafts[i] }))); onClose(); }
  };
  return createPortal(<div className="photo-editor-backdrop" data-no-ptr><section className="photo-editor card" role="dialog" aria-modal="true" aria-label={photo ? '사진 기록 수정' : '사진 등록'}>
    <div className="row"><h2 style={{ flex: 1, margin: 0 }}>{photo ? '사진 기록 수정' : '사진 등록'}</h2><button className="btn" onClick={onClose}>닫기</button></div>
    {files && files.length > 1 && <><p className="small muted">공통 내용을 입력한 뒤 사진을 골라 개별 수정할 수 있어요. 공통 내용을 다시 바꾸면 모든 사진에 적용됩니다.</p><div className="chips"><button className={`chip${selected === -1 ? ' active' : ''}`} onClick={() => setSelected(-1)}>공통</button>{files.map((file, i) => <button key={i} className={`chip${selected === i ? ' active' : ''}`} onClick={() => setSelected(i)}>{i + 1}. {file.name}</button>)}</div></>}
    <EditorFields key={selected} value={selected === -1 ? common : drafts[selected]} onChange={v => selected === -1 ? updateCommon(v) : setDrafts(old => old.map((d, i) => i === selected ? v : d))} />
    {error && <p role="alert">{error}</p>}
    <button className="btn primary big" disabled={busy} onClick={() => void save()}>{photo ? '저장' : `${files?.length ?? 0}장 등록`}</button>
  </section></div>, document.body);
}
