import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { apiFetch, shortName, useAuth } from '../../lib/api';

interface Comment { id: string; member: string; body: string; createdAt: string }

function commentDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Tokyo', month: 'short', day: 'numeric' }).format(date);
}

export function PhotoComments({ photoId, children }: { photoId: string; children: ReactNode }) {
  const auth = useAuth();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = `/photos/${encodeURIComponent(photoId)}/comments`;
  const load = () => apiFetch<{ comments: Comment[] }>(path).then((data) => { setComments(data.comments); setError(''); }).catch(() => setError('댓글을 불러오지 못했어요.'));
  useEffect(() => { let active = true; apiFetch<{ comments: Comment[] }>(path).then((data) => { if (active) setComments(data.comments); }).catch(() => { if (active) setError('댓글을 불러오지 못했어요.'); }); return () => { active = false; }; }, [path]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const comment = await apiFetch<Comment>(path, { method: 'POST', body: JSON.stringify({ body }) });
      setComments((previous) => [...(previous ?? []), comment]); setBody('');
    } catch { setError('댓글을 저장하지 못했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    setBusy(true); setError('');
    try { await apiFetch(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' }); setComments((previous) => previous?.filter((comment) => comment.id !== id) ?? []); }
    catch { setError('댓글을 삭제하지 못했어요.'); }
    finally { setBusy(false); }
  };
  return <section className="photo-comments" aria-label="사진 댓글">
    <div className="photo-comments-scroll">
    {children}
    <div className="photo-comments-title">댓글 {comments?.length ?? ''}</div>
    <div className="photo-comments-list">
      {!comments && !error && <p>댓글을 불러오는 중이에요…</p>}
      {comments?.length === 0 && <p>첫 댓글을 남겨보세요.</p>}
      {comments?.map((comment) => <div className="photo-comment" key={comment.id}><span className="comment-avatar" aria-hidden="true">{shortName(comment.member).slice(0, 1)}</span><div className="comment-content"><p><b>{shortName(comment.member)}</b> {comment.body}</p><time dateTime={comment.createdAt}>{commentDate(comment.createdAt)}</time></div>{auth?.member === comment.member && <button onClick={() => void remove(comment.id)} disabled={busy} aria-label={`${shortName(comment.member)}의 댓글 삭제`}><Trash2 size={15} /></button>}</div>)}
      {error && <p role="status">{error} {!comments && <button onClick={() => void load()}>다시 시도</button>}</p>}
    </div>
    </div>
    <form onSubmit={submit} className="photo-comment-form"><span className="comment-avatar" aria-hidden="true">{auth ? shortName(auth.member).slice(0, 1) : '나'}</span><input aria-label="댓글 입력" placeholder="댓글 달기..." maxLength={300} value={body} onChange={(e) => setBody(e.target.value)} /><button type="submit" disabled={busy || !comments || !body.trim()} aria-label="댓글 등록"><Send size={18} /></button></form>
  </section>;
}
