import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { shortName, useAuth } from '../../lib/api';
import { ProfileCrop } from './ProfileCrop';
import { saveProfile, useProfiles } from '../../lib/profiles';

export function ProfileAvatar({ member, className }: { member: string; className: string }) {
  const profiles = useProfiles();
  const [failed, setFailed] = useState('');
  const url = profiles[member];
  return <span className={className} aria-hidden="true">{url && failed !== url ? <img src={url} alt="" onError={() => setFailed(url)} /> : shortName(member).slice(0, 1)}</span>;
}

export function ProfileEditor() {
  const auth = useAuth();
  const profiles = useProfiles();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  if (!auth) return null;
  const change = (selected?: File) => {
    setError('');
    if (selected && !selected.type.startsWith('image/')) setError('이미지 파일을 선택해 주세요');
    else if (selected) setFile(selected);
    if (input.current) input.current.value = '';
  };
  const reset = async () => {
    setBusy(true); setError('');
    try { await saveProfile(); } catch (e) { setError(e instanceof Error ? e.message : '사진을 삭제하지 못했어요'); } finally { setBusy(false); }
  };
  return <div className="profile-editor"><ProfileAvatar member={auth.member} className="lb-avatar" /><div className="profile-editor-copy"><b>{shortName(auth.member)}의 프로필</b><span>사진과 댓글에 표시돼요</span></div><input ref={input} type="file" accept="image/*" hidden onChange={e => change(e.target.files?.[0])} /><button className="profile-edit-button" disabled={busy} onClick={() => input.current?.click()}><Camera size={15} /> {busy ? '저장 중…' : '사진 변경'}</button>{profiles[auth.member] && <button className="profile-reset" disabled={busy} onClick={() => void reset()}>기본으로</button>}{error && <p className="profile-error" role="alert">{error}</p>}{file && <ProfileCrop file={file} onClose={() => setFile(null)} />}</div>;
}
