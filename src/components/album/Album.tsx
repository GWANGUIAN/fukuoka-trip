import { useCallback, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, Grid2X2, Images, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { trip } from '../../data/trip';
import { shortName } from '../../lib/api';
import { DAY_COLOR } from '../../lib/labels';
import { formatDate } from '../../lib/date';
import { refreshPhotos, usePhotos, type Photo } from '../../lib/photos';
import { useLocalStorage } from '../../lib/storage';
import { Lightbox, Thumbs, UploadButton } from './PhotoParts';
import { ProfileEditor } from './ProfileAvatar';
import './album.css';

interface Group {
  key: string;
  title: string;
  color?: string;
  sub: { key: string; title?: string; photos: Photo[] }[];
}

const byTaken = (a: Photo, b: Photo) => (a.takenAt ?? a.createdAt).localeCompare(b.takenAt ?? b.createdAt);

export function Album() {
  const all = usePhotos();
  const [view, setView] = useLocalStorage<'gallery' | 'schedule'>('fk-album-view', 'gallery');
  const [member, setMember] = useState<string | null>(null);
  const [tag, setTag] = useState<string>('');
  // key: null = 모아보기 전체, 문자열 = 일정별 보기의 한 묶음
  const [open, setOpen] = useState<{ key: string | null; i: number } | null>(null);

  const close = useCallback(() => setOpen(null), []);

  const tags = useMemo(() => [...new Set((all ?? []).flatMap(p => p.tags ?? []))].sort(), [all]);
  const photos = useMemo(() => all?.filter(p => (!member || p.member === member) && (!tag || (p.tags ?? []).includes(tag))) ?? null, [all, member, tag]);

  const groups = useMemo<Group[]>(() => {
    if (!photos) return [];
    const out: Group[] = [];
    for (const d of trip.days) {
      const dayPhotos = photos.filter((p) => p.day === d.day);
      if (!dayPhotos.length) continue;
      const sub = [
        ...d.items.map((it) => ({ key: it.id, title: `${it.time ?? ''} ${it.title}`.trim(), photos: dayPhotos.filter((p) => p.itemId === it.id) })),
        { key: `${d.day}-etc`, title: '그 외', photos: dayPhotos.filter((p) => !d.items.some((it) => it.id === p.itemId)) },
      ].filter((s) => s.photos.length);
      out.push({ key: `day${d.day}`, title: `DAY ${d.day} · ${formatDate(d.date)}`, color: DAY_COLOR[d.day - 1], sub });
    }
    const etc = photos.filter((p) => !trip.days.some((d) => d.day === p.day));
    if (etc.length) out.push({ key: 'etc', title: '여행 전·기타', sub: [{ key: 'etc', photos: etc }] });
    return out;
  }, [photos]);

  // 모아보기: 일자 안에서는 일정 구분 없이 촬영 시각 순, 크게 보기는 전체를 이어서 넘긴다
  const gallery = useMemo(() => groups.map((g) => ({ ...g, photos: g.sub.flatMap((s) => s.photos).sort(byTaken) })), [groups]);
  const flat = useMemo(() => gallery.flatMap((g) => g.photos), [gallery]);

  return (
    <div className="album">
      <div className="album-heading">
        <div className="album-heading-copy"><h2>여행 사진 <span>{all ? all.length : '…'}</span></h2><p>함께 남긴 우리의 순간</p></div>
        <button className="album-refresh" onClick={() => refreshPhotos()} aria-label="사진 새로고침"><RefreshCw size={17} /></button>
        <UploadButton label="사진 추가" className="album-upload" />
      </div>

      <ProfileEditor />

      {all && all.length === 0 && (
        <div className="album-empty">
          <Images size={24} aria-hidden="true" /><strong>아직 사진이 없어요</strong><span>여행의 첫 장면을 함께 남겨보세요.</span>
        </div>
      )}

      {all && all.length > 0 && (
        <div className="album-controls">
          <div className="album-view" role="group" aria-label="사진 보기 방식">
            <button className={view === 'gallery' ? 'on' : ''} aria-pressed={view === 'gallery'} onClick={() => setView('gallery')}><Grid2X2 size={16} aria-hidden="true" /> 모아보기</button>
            <button className={view === 'schedule' ? 'on' : ''} aria-pressed={view === 'schedule'} onClick={() => setView('schedule')}><CalendarDays size={16} aria-hidden="true" /> 일정별</button>
          </div>
          <div className="album-filter-head"><span><SlidersHorizontal size={14} aria-hidden="true" /> 올린 사람</span>{(member || tag) && <button onClick={() => { setMember(null); setTag(''); }}><X size={13} aria-hidden="true" /> 초기화</button>}</div>
          <div className="album-members" role="group" aria-label="사진 올린 사람">
            <button className={`album-member${member === null ? ' active' : ''}`} aria-pressed={member === null} onClick={() => setMember(null)}>모두 <span>{all.length}</span></button>
            {trip.members.map((m) => (
              <button key={m} className={`album-member${member === m ? ' active' : ''}`} aria-pressed={member === m} onClick={() => setMember(m)}>
                {shortName(m)} <span>{all.filter((p) => p.member === m).length}</span>
              </button>
            ))}
          </div>
          {tags.length > 0 && <label className="album-tag"><span>태그</span><select value={tag} onChange={e => setTag(e.target.value)}><option value="">전체 태그</option>{tags.map(t => <option key={t} value={t}>#{t}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></label>}
          {(member || tag) && photos && <p className="album-filter-result">조건에 맞는 사진 {photos.length}장</p>}
        </div>
      )}

      {all && all.length > 0 && photos?.length === 0 && <div className="album-empty"><Images size={24} aria-hidden="true" /><strong>조건에 맞는 사진이 없어요</strong><span>다른 멤버나 태그를 선택해 보세요.</span><button onClick={() => { setMember(null); setTag(''); }}>필터 초기화</button></div>}

      {view === 'gallery' &&
        gallery.map((g) => (
          <section key={g.key} className="album-group">
            <h2 className="album-group-title">
              <span className="album-day-dot" style={{ background: g.color ?? 'var(--text-3)' }} />{g.title} <span className="album-group-count">{g.photos.length}장</span>
            </h2>
            <div className="gallery">
              <Thumbs photos={g.photos} onOpen={(i) => setOpen({ key: null, i: flat.indexOf(g.photos[i]) })} />
            </div>
          </section>
        ))}

      {view === 'schedule' &&
        groups.map((g) => (
          <section key={g.key} className="album-group album-schedule-group">
            <h2 className="album-group-title"><span className="album-day-dot" style={{ background: g.color ?? 'var(--text-3)' }} />{g.title}</h2>
            {g.sub.map((s) => (
              <div key={s.key} className="album-schedule-item">
                {s.title && <div className="album-schedule-title">{s.title}</div>}
                <Thumbs photos={s.photos} onOpen={(i) => setOpen({ key: s.key, i })} />
              </div>
            ))}
          </section>
        ))}

      {open && (
        <Lightbox
          photos={open.key === null ? flat : (groups.flatMap((g) => g.sub).find((s) => s.key === open.key)?.photos ?? [])}
          index={open.i}
          onClose={close}
        />
      )}
    </div>
  );
}
