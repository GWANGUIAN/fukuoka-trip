import { useEffect, useState } from 'react';
import { placeMap } from '../data/places';
import { stampPlaces } from '../data/stamps';
import { trip } from '../data/trip';
import { shortName, useAuth } from '../lib/api';
import { getStamps, STAMPS_CHANGED, type StampRecord } from '../lib/stamps';

export function StampBook() {
  const auth = useAuth();
  const [member, setMember] = useState(auth?.member ?? trip.members[0]);
  const [records, setRecords] = useState<StampRecord[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const refresh = () => { setLoading(true); getStamps().then((data) => { if (active) { setRecords(data); setError(''); } }).catch((e: Error) => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); }); };
    refresh(); window.addEventListener(STAMPS_CHANGED, refresh);
    return () => { active = false; window.removeEventListener(STAMPS_CHANGED, refresh); };
  }, []);
  const mine = records.filter((record) => record.member === member);
  return <section className="stamp-book card">
    <div className="stamp-book-heading"><div><h2>여행 스탬프</h2><p className="small muted">발걸음마다 남기는 후쿠오카 여행의 기억</p></div><strong>{mine.length} / {stampPlaces.length}</strong></div>
    <div className="chips wrap" aria-label="도장첩 멤버 선택">{trip.members.map((m) => <button key={m} className={`chip${member === m ? ' active' : ''}`} aria-pressed={member === m} onClick={() => setMember(m)}>{shortName(m)}</button>)}</div>
    {loading && <p className="small muted" role="status">도장첩을 불러오는 중…</p>}
    {error && <p className="small" role="alert">{error} <button className="btn" onClick={() => window.dispatchEvent(new Event(STAMPS_CHANGED))}>다시 시도</button></p>}
    {!loading && !error && <div className="stamp-grid">{stampPlaces.map((s) => {
      const record = mine.find((r) => r.placeId === s.id);
      return <div className={`stamp-tile${record ? ' earned' : ''}`} key={s.id}>
        <div className="stamp-art">{record ? <img src={`${import.meta.env.BASE_URL}stamps/${s.id}.png`} alt="" /> : <span>아직 비어 있어요</span>}</div>
        <strong>{placeMap[s.id]?.name ?? s.id}</strong><span className="xs muted">{record ? new Date(record.earnedAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }) : '미획득'}</span>
      </div>;
    })}</div>}
  </section>;
}
