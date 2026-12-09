import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { APIProvider, AdvancedMarker, Map, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { places, placeMap } from '../../data/places';
import { MAPS_KEY, MAP_ID } from '../../lib/maps';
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
      const matches = response.places ?? [];
      setNearbyResults(nearby); setResults(matches);
      if (!matches.length) setError('검색 결과가 없어요. 검색어를 바꾸거나 장소 이름을 직접 입력해 주세요.');
    } catch (cause) {
      setResults([]);
      const message = cause instanceof Error ? cause.message : String(cause);
      console.warn('Places search failed:', message);
      if (/PERMISSION_DENIED|REQUEST_DENIED/i.test(message)) {
        setError('장소 검색 권한이 거부됐어요. Google Cloud의 Places API (New), 결제 및 API 키 제한을 확인해 주세요. (PERMISSION_DENIED)');
      } else if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT/i.test(message)) {
        setError('장소 검색 요청 한도에 도달했어요. 잠시 후 다시 시도하거나 장소 이름을 직접 입력해 주세요.');
      } else {
        setError('장소 검색에 실패했어요. 인터넷 연결을 확인하고 다시 시도해 주세요. 계속 실패하면 장소 이름을 직접 입력할 수 있어요.');
      }
    }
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

function CenterPreview({ position }: { position: google.maps.LatLngLiteral }) {
  const map = useMap();
  useEffect(() => { if (map) { map.panTo(position); map.setZoom(16); } }, [map, position.lat, position.lng]);
  return null;
}

function LocationPreview({ value }: { value: Draft }) {
  const lib = useMapsLibrary('places');
  const [resolved, setResolved] = useState<google.maps.LatLngLiteral | null>(null);
  const [failed, setFailed] = useState(false);
  const preset = value.placeId ? placeMap[value.placeId] : undefined;
  const explicit = value.latitude != null && value.longitude != null ? { lat: value.latitude, lng: value.longitude } : preset ? { lat: preset.lat, lng: preset.lng } : null;
  useEffect(() => {
    let active = true;
    setResolved(null); setFailed(false);
    if (!explicit && value.googlePlaceId && lib) {
      const place = new lib.Place({ id: value.googlePlaceId });
      place.fetchFields({ fields: ['location'] }).then(() => {
        if (active && place.location) setResolved({ lat: place.location.lat(), lng: place.location.lng() });
        else if (active) setFailed(true);
      }).catch(() => { if (active) setFailed(true); });
    }
    return () => { active = false; };
  }, [lib, value.googlePlaceId, explicit?.lat, explicit?.lng]);
  const position = explicit ?? resolved;
  if (!position) return <div className="location-preview-empty small muted">{value.googlePlaceId ? (failed ? '장소의 위치를 불러오지 못했어요.' : '장소 위치를 불러오는 중…') : '좌표가 있는 장소를 선택하면 지도에 표시돼요.'}</div>;
  return <section className="location-preview" aria-label="선택한 위치 지도">
    <div className="location-preview-heading"><strong>{value.locationSource === 'gps' ? '현재 위치' : '선택한 위치'}</strong><span>{position.lat.toFixed(5)}, {position.lng.toFixed(5)}</span></div>
    <div className="location-preview-map"><Map mapId={MAP_ID} defaultCenter={position} defaultZoom={16} gestureHandling="cooperative" disableDefaultUI zoomControl><CenterPreview position={position} /><AdvancedMarker position={position} title={value.locationSource === 'gps' ? '현재 사진 위치' : '선택한 사진 위치'}><span className="current-location-pin" /></AdvancedMarker></Map></div>
    <p className="xs muted">{value.locationSource === 'gps' ? '현재 기기에서 확인한 위치예요.' : '사진에 연결할 장소 위치예요.'}</p>
  </section>;
}

function EditorFields({ value, onChange }: { value: Draft; onChange: (v: Draft) => void }) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(value.locationSource === 'gps' && value.latitude != null && value.longitude != null ? { lat: value.latitude, lng: value.longitude } : null);
  const [error, setError] = useState('');
  const [tagText, setTagText] = useState((value.tags ?? []).map(t => `#${t}`).join(' '));
  const set = (v: Partial<Draft>) => onChange({ ...value, ...v });
  const locate = () => {
    if (!navigator.geolocation) { setError('이 기기에서 위치를 사용할 수 없어요.'); return; }
    setError('현재 위치를 확인하고 있어요…');
    navigator.geolocation.getCurrentPosition(p => { const c = { lat: p.coords.latitude, lng: p.coords.longitude }; setCoords(c); set({ placeId: null, locationSource: 'gps', googlePlaceId: null, locationName: '', latitude: c.lat, longitude: c.lng }); setError('현재 위치를 가져왔어요. 장소 이름을 입력하거나 주변 장소를 선택하세요.'); }, (e) => setError(e.code === 1 ? '브라우저에서 위치 권한을 허용한 뒤 다시 시도해 주세요.' : e.code === 3 ? '위치 확인 시간이 초과됐어요. 다시 시도해 주세요.' : '위치를 가져오지 못했어요. 기기 위치 설정을 확인해 주세요.'), { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  };
  return <div className="stack" style={{ gap: 12 }}>
    <label className="photo-label">앱에 있는 장소<select value={value.locationSource === 'existing' || (!value.locationSource && value.placeId) ? value.placeId ?? '' : ''} onChange={e => { const p = placeMap[e.target.value]; set({ placeId: p?.id ?? null, locationSource: p ? 'existing' : null, locationName: null, googlePlaceId: null, latitude: p?.lat ?? null, longitude: p?.lng ?? null }); }}><option value="">선택 안 함</option>{places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label className="photo-label">장소 이름 직접 입력<input value={value.locationSource === 'manual' || value.locationSource === 'gps' ? value.locationName ?? '' : ''} onChange={e => set({ placeId: null, locationSource: value.locationSource === 'gps' ? 'gps' : 'manual', locationName: e.target.value, googlePlaceId: null, latitude: value.locationSource === 'gps' ? value.latitude : null, longitude: value.locationSource === 'gps' ? value.longitude : null })} placeholder="예: 골목 카페" /></label>
    <button className="btn" onClick={locate}>현재 위치 가져오기</button>
    {error && <span className="xs muted" role="status">{error}</span>}
    {MAPS_KEY ? <APIProvider apiKey={MAPS_KEY} language="ko" region="JP"><LocationPreview value={value} /><PlaceSearch coords={coords} onSelect={(id, nearby) => set({ placeId: null, locationSource: nearby && coords ? 'gps' : 'google', googlePlaceId: id, locationName: null, latitude: nearby ? coords?.lat ?? null : null, longitude: nearby ? coords?.lng ?? null : null })} />{value.googlePlaceId && <div className="small">선택한 장소: <GooglePlaceName id={value.googlePlaceId} /></div>}</APIProvider> : <span className="xs muted">지도 키가 없어 검색과 지도 미리보기를 사용할 수 없어요. 장소를 직접 입력할 수 있어요.</span>}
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
  const urls = useMemo(() => (files ?? []).map(f => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach(u => URL.revokeObjectURL(u)), [urls]);
  const multi = urls.length > 1;
  const current = selected >= 0 ? selected : 0;
  const previewSrc = photo ? photo.thumbUrl : urls[current];
  const updateCommon = (value: Draft) => { setCommon(value); setDrafts(old => old.map(d => ({ ...d, ...value }))); };
  const save = async () => {
    const values = photo ? [common] : drafts;
    if (values.some(d => d.locationSource === 'gps' && !d.googlePlaceId && !d.locationName?.trim())) { setError('현재 위치에 표시할 장소 이름을 입력하거나 주변 장소를 선택해 주세요.'); return; }
    setError('');
    if (photo) { setBusy(true); try { await updatePhoto(photo.id, common); onClose(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
    else if (files) { uploadPhotoEntries(files.map((file, i) => ({ file, ctx: drafts[i] }))); onClose(); }
  };
  return createPortal(<div className="photo-editor-backdrop" data-no-ptr><section className="photo-editor card" role="dialog" aria-modal="true" aria-label={photo ? '사진 기록 수정' : '사진 등록'}>
    <div className="photo-editor-head"><button className="btn" onClick={onClose}>닫기</button><h2>{photo ? '기록 수정' : '새 사진'}</h2><button className="btn primary" disabled={busy} onClick={() => void save()}>{photo ? '저장' : `${files?.length ?? 0}장 등록`}</button></div>
    {previewSrc && <div className="photo-editor-preview"><img src={previewSrc} alt="" />{multi && <span className="photo-editor-count">{current + 1}/{urls.length}</span>}</div>}
    {multi && <><div className="photo-editor-strip">{urls.map((u, i) => <button key={i} className={i === selected ? 'active' : ''} aria-label={`${i + 1}번 사진 편집`} onClick={() => setSelected(i)}><img src={u} alt="" /></button>)}</div>
      <div className="chips"><button className={`chip${selected === -1 ? ' active' : ''}`} onClick={() => setSelected(-1)}>전체 공통</button><span className="xs muted">{selected === -1 ? '모든 사진에 적용돼요' : `${selected + 1}번 사진만 수정 중`}</span></div></>}
    <EditorFields key={selected} value={selected === -1 ? common : drafts[selected]} onChange={v => selected === -1 ? updateCommon(v) : setDrafts(old => old.map((d, i) => i === selected ? v : d))} />
    {error && <p role="alert">{error}</p>}
  </section></div>, document.body);
}
