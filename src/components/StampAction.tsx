import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Stamp } from 'lucide-react';
import { stampPlace } from '../data/stamps';
import { useAuth } from '../lib/api';
import { collectStamp, getStamps, STAMPS_CHANGED } from '../lib/stamps';

export function StampAction({ placeId }: { placeId: string }) {
  const auth = useAuth();
  const [earned, setEarned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    if (!auth || !stampPlace(placeId)) { setEarned(false); return; }
    const refresh = () => { getStamps().then((records) => { if (active) setEarned(records.some((r) => r.member === auth.member && r.placeId === placeId)); }).catch(() => {}); };
    refresh();
    window.addEventListener(STAMPS_CHANGED, refresh);
    return () => { active = false; window.removeEventListener(STAMPS_CHANGED, refresh); };
  }, [auth?.token, auth?.member, placeId]);
  if (!stampPlace(placeId)) return null;
  async function collect() {
    setBusy(true); setMessage('');
    try { await collectStamp(placeId); setEarned(true); setMessage('도장첩에 스탬프를 찍었어요!'); }
    catch (e) { setMessage((e as Error).message); }
    finally { setBusy(false); }
  }
  return <div className="stamp-action">
    {auth ? <button className="btn primary" disabled={busy || earned} onClick={collect}><Stamp size={15} />{earned ? '도장 획득 완료' : busy ? '위치 확인 중…' : '스탬프 찍기'}</button>
      : <Link className="btn" to="/together?tab=stamps"><Stamp size={15} /> 로그인하고 스탬프 찍기</Link>}
    {message && <span className="xs muted" role="status">{message}</span>}
  </div>;
}
