import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Download, Heart, ImagePlus, RotateCcw, Trash2, X } from 'lucide-react';
import { PhotoEditor, GoogleName } from './PhotoEditor';
import { trip } from '../../data/trip';
import { placeMap } from '../../data/places';
import { shortName, useAuth } from '../../lib/api';
import { deletePhoto, dismissFailed, downloadUrl, retryFailed, useUploadJobs, type Photo, type UploadContext } from '../../lib/photos';
import { usePhotoLikes } from '../../lib/photoLikes';
import { PhotoComments } from './PhotoComments';

/** 사진 올리기 버튼 (숨긴 file input) */
export function UploadButton({ ctx, label = '사진 올리기', className = 'btn primary big' }: { ctx?: UploadContext; label?: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  return (
    <>
      <button className={className} onClick={() => ref.current?.click()}>
        <ImagePlus size={15} /> {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) setFiles(Array.from(e.target.files).filter(f => f.type.startsWith('image/')));
          e.target.value = '';
        }}
      />
      {files.length > 0 && <PhotoEditor files={files} ctx={ctx} onClose={() => setFiles([])} />}
    </>
  );
}

/** 업로드 진행 상태: 어느 화면에서 올려도 보이게 하단 탭 위에 띄운다 */
export function UploadStatus() {
  const jobs = useUploadJobs();
  if (jobs.length === 0) return null;
  const active = jobs.filter((j) => j.status === 'wait' || j.status === 'up').length;
  const done = jobs.filter((j) => j.status === 'done').length;
  const failed = jobs.filter((j) => j.status === 'fail');
  return (
    <div className="upload-toast card small stack" role="status">
      {active > 0 && (
        <div className="row">
          <span className="spinner" /> 사진 올리는 중 {done}/{done + active}
        </div>
      )}
      {failed.length > 0 && (
        <div className="row" style={{ color: 'var(--primary)', flexWrap: 'wrap' }}>
          {failed.length}장 실패 · {failed[0].error}
          <button className="btn" onClick={retryFailed}><RotateCcw size={13} /> 다시 시도</button>
          <button className="btn" onClick={dismissFailed}>닫기</button>
        </div>
      )}
    </div>
  );
}

export function Thumbs({ photos, onOpen, size = 'grid' }: { photos: Photo[]; onOpen: (i: number) => void; size?: 'grid' | 'strip' }) {
  return (
    <div className={size === 'grid' ? 'photo-grid' : 'photo-strip'}>
      {photos.map((p, i) => (
        <button key={p.id} className="photo-cell" onClick={() => onOpen(i)} aria-label="사진 크게 보기">
          <img src={p.thumbUrl} alt="" loading="lazy" decoding="async" />
        </button>
      ))}
    </div>
  );
}

const itemTitle = (p: Photo) => {
  const d = trip.days.find((x) => x.day === p.day);
  return d?.items.find((i) => i.id === p.itemId)?.title;
};
const fmtTaken = (s: string | null) => {
  if (!s) return '';
  const [d, t] = s.split('T');
  const [, m, day] = d.split('-');
  return `${Number(m)}/${Number(day)} ${t.slice(0, 5)}`;
};

/** 전체 화면 보기 · 스와이프 · 원본 다운로드 · 내 사진 삭제 */
export function Lightbox({ photos, index, onClose }: { photos: Photo[]; index: number; onClose: () => void }) {
  const auth = useAuth();
  const reactions = usePhotoLikes();
  const [i, setI] = useState(index);
  const [editing, setEditing] = useState(false);
  const touch = useRef<number | null>(null);
  const p = photos[Math.min(i, photos.length - 1)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1));
      if (e.key === 'ArrowRight') setI((x) => Math.min(photos.length - 1, x + 1));
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, photos.length]);

  useEffect(() => {
    if (photos.length === 0) onClose();
  }, [photos.length, onClose]);

  if (!p) return null;
  const place = p.placeId ? placeMap[p.placeId] : undefined;
  const title = itemTitle(p);
  const reaction = reactions.likes?.find((item) => item.photoId === p.id);

  return createPortal(
    <div className="lightbox" data-no-ptr>
      <div className="lb-content">
      <div className="lb-top">
        <div className="lb-profile"><span className="lb-avatar" aria-hidden="true">{shortName(p.member).slice(0, 1)}</span><span><b>{shortName(p.member)}</b><small>{p.locationName || place?.name || '우리의 여행'} · {i + 1} / {photos.length}</small></span></div>
        <button className="lb-close" onClick={onClose} aria-label="닫기"><X size={22} /></button>
      </div>
      <div className="lb-img" onTouchStart={(e) => (touch.current = e.touches[0].clientX)} onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (dx > 50) setI((x) => Math.max(0, x - 1));
        if (dx < -50) setI((x) => Math.min(photos.length - 1, x + 1));
      }}>
        <img key={p.id} src={p.thumbUrl} alt={p.caption || '여행 사진'} />
        {i > 0 && <button className="lb-nav left" onClick={() => setI(i - 1)} aria-label="이전"><ChevronLeft size={22} /></button>}
        {i < photos.length - 1 && <button className="lb-nav right" onClick={() => setI(i + 1)} aria-label="다음"><ChevronRight size={22} /></button>}
      </div>
      <div className="lb-details">
        <PhotoComments key={p.id} photoId={p.id}>
        <div className="lb-actions">
          <button className={`lb-action lb-like${reaction?.liked ? ' is-liked' : ''}`} disabled={!reactions.likes || reactions.busy} aria-pressed={!!reaction?.liked} aria-label={`좋아요 ${reaction?.count ?? 0}개${reaction?.liked ? ', 취소' : ', 누르기'}`} onClick={() => void reactions.toggle(p.id)}>
            <Heart size={25} fill={reaction?.liked ? 'currentColor' : 'none'} /> <span>{reaction?.count ?? 0}</span>
          </button>
          <div className="lb-tools"><a className="lb-action" href={downloadUrl(p)} target="_blank" rel="noreferrer"><Download size={17} /> 원본</a>
          {auth?.member === p.member && <button className="lb-action" onClick={() => setEditing(true)}>수정</button>}
          {auth?.member === p.member && (
            <button
              className="lb-action"
              onClick={async () => {
                if (!confirm('이 사진을 지울까요? 3명 모두에게서 사라져요.')) return;
                try {
                  await deletePhoto(p.id);
                  setI((x) => Math.max(0, x - (x === photos.length - 1 ? 1 : 0)));
                } catch (e) {
                  alert((e as Error).message);
                }
              }}
            >
              <Trash2 size={16} /> 삭제
            </button>
          )}
          </div>
        </div>
        <div className="lb-caption">{p.caption && <p><b>{shortName(p.member)}</b> {p.caption}</p>}{!!p.tags?.length && <p className="lb-tags">{p.tags.map(t => `#${t}`).join(' ')}</p>}<p className="lb-meta">{[fmtTaken(p.takenAt), p.day ? `DAY ${p.day}` : '', title, p.locationName || place?.name].filter(Boolean).join(' · ')} {p.googlePlaceId && <GoogleName id={p.googlePlaceId} />}</p>{reactions.error && <p className="lb-like-error" role="status">{reactions.error}</p>}</div>
        </PhotoComments>
      </div>
      </div>
      {editing && <PhotoEditor photo={p} onClose={() => setEditing(false)} />}
    </div>,
    document.body,
  );
}
