import { ProfileAvatar } from './ProfileAvatar';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Heart, ImagePlus, RotateCcw, Trash2, X } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Virtual } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import 'swiper/css/virtual';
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
  const [dragging, setDragging] = useState(false);
  const swiper = useRef<SwiperInstance | null>(null);
  const p = photos[Math.min(i, photos.length - 1)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') swiper.current?.slidePrev();
      if (e.key === 'ArrowRight') swiper.current?.slideNext();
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

  return createPortal(
    <div className="lightbox" data-no-ptr>
      <div className="lb-content">
      <div className="lb-top">
        <div className="lb-profile"><ProfileAvatar member={p.member} className="lb-avatar" /><span><b>{shortName(p.member)}</b><small>{p.locationName || place?.name || '우리의 여행'} · {i + 1} / {photos.length}</small></span></div>
        <button className="lb-close" onClick={onClose} aria-label="닫기"><X size={22} /></button>
      </div>
      <Swiper className="lb-swiper" modules={[Virtual]} virtual initialSlide={index} onSwiper={(instance) => { swiper.current = instance; }} onSlideChange={(instance) => { setI(instance.activeIndex); setEditing(false); }} onTouchStart={() => setDragging(true)} onTouchEnd={() => setDragging(false)} touchStartPreventDefault={false} aria-label="사진과 댓글, 좌우로 밀어 이동">
        {photos.map((photo, photoIndex) => {
          const photoPlace = photo.placeId ? placeMap[photo.placeId] : undefined;
          const title = itemTitle(photo);
          const reaction = reactions.likes?.find((item) => item.photoId === photo.id);
          return <SwiperSlide key={photo.id} virtualIndex={photoIndex}>
            {({ isActive }) => <div className="lb-details" aria-hidden={!isActive} ref={(element) => { if (element) element.inert = !isActive && !dragging; }}>
        <PhotoComments key={photo.id} photoId={photo.id}>
        <div className="lb-img"><img src={photo.thumbUrl} alt={photo.caption || '여행 사진'} draggable={false} onDragStart={(event) => event.preventDefault()} /></div>
        <div className="lb-actions">
          <button className={`lb-action lb-like${reaction?.liked ? ' is-liked' : ''}`} disabled={!reactions.likes || reactions.busy} aria-pressed={!!reaction?.liked} aria-label={`좋아요 ${reaction?.count ?? 0}개${reaction?.liked ? ', 취소' : ', 누르기'}`} onClick={() => void reactions.toggle(photo.id)}>
            <Heart size={25} fill={reaction?.liked ? 'currentColor' : 'none'} /> <span>{reaction?.count ?? 0}</span>
          </button>
          <div className="lb-tools"><a className="lb-action" href={downloadUrl(photo)} target="_blank" rel="noreferrer"><Download size={17} /> 원본</a>
          {auth?.member === photo.member && <button className="lb-action" onClick={() => setEditing(true)}>수정</button>}
          {auth?.member === photo.member && (
            <button
              className="lb-action"
              onClick={async () => {
                if (!confirm('이 사진을 지울까요? 3명 모두에게서 사라져요.')) return;
                try {
                  await deletePhoto(photo.id);
                  if (photoIndex === photos.length - 1) swiper.current?.slidePrev(0);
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
        <div className="lb-caption">{photo.caption && <p><b>{shortName(photo.member)}</b> {photo.caption}</p>}{!!photo.tags?.length && <p className="lb-tags">{photo.tags.map(t => `#${t}`).join(' ')}</p>}<p className="lb-meta">{[fmtTaken(photo.takenAt), photo.day ? `DAY ${photo.day}` : '', title, photo.locationName || photoPlace?.name].filter(Boolean).join(' · ')} {photo.googlePlaceId && <GoogleName id={photo.googlePlaceId} />}</p>{reactions.error && <p className="lb-like-error" role="status">{reactions.error}</p>}</div>
        </PhotoComments>
      </div>}
          </SwiperSlide>;
        })}
      </Swiper>
      </div>
      {editing && <PhotoEditor photo={p} onClose={() => setEditing(false)} />}
    </div>,
    document.body,
  );
}
