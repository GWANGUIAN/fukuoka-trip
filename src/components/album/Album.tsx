import { useCallback, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { trip } from '../../data/trip';
import { shortName } from '../../lib/api';
import { DAY_COLOR } from '../../lib/labels';
import { formatDate } from '../../lib/date';
import { refreshPhotos, usePhotos, type Photo } from '../../lib/photos';
import { useLocalStorage } from '../../lib/storage';
import { Lightbox, Thumbs, UploadButton } from './PhotoParts';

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
    <div className="stack" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 8 }}>
        <div style={{ flex: 1, display: 'grid' }}>
          <UploadButton />
        </div>
        <button className="icon-btn" onClick={() => refreshPhotos()} aria-label="새로고침"><RefreshCw size={16} /></button>
      </div>
      <div className="xs faint" style={{ marginTop: -8 }}>
        촬영 시각으로 일정에 자동 분류돼요 · 원본도 함께 저장 · {all ? `${all.length}장` : '불러오는 중…'}
      </div>

      {all && all.length === 0 && (
        <div className="card small muted" style={{ textAlign: 'center', padding: 28 }}>
          아직 사진이 없어요. 여행 중 찍은 사진을 올려 같이 봐요 📷
        </div>
      )}

      {all && all.length > 0 && (
        <div className="stack">
          <div className="seg wide">
            <button className={view === 'gallery' ? 'on' : ''} aria-pressed={view === 'gallery'} onClick={() => setView('gallery')}>모아보기</button>
            <button className={view === 'schedule' ? 'on' : ''} aria-pressed={view === 'schedule'} onClick={() => setView('schedule')}>일정별</button>
          </div>
          <div className="chips">
            <button className={`chip${member === null ? ' active' : ''}`} onClick={() => setMember(null)}>모두</button>
            {trip.members.map((m) => (
              <button key={m} className={`chip${member === m ? ' active' : ''}`} onClick={() => setMember(m)}>
                {shortName(m)} {all.filter((p) => p.member === m).length}
              </button>
            ))}
          </div>
          {tags.length > 0 && <label className="photo-label">해시태그 필터<select value={tag} onChange={e => setTag(e.target.value)}><option value="">전체 태그</option>{tags.map(t => <option key={t} value={t}>#{t}</option>)}</select></label>}
          {photos?.length === 0 && <div className="small faint">아직 올린 사진이 없어요</div>}
        </div>
      )}

      {view === 'gallery' &&
        gallery.map((g) => (
          <section key={g.key}>
            <h2 className="section-title" style={{ color: g.color }}>
              {g.title} <span className="more">{g.photos.length}장</span>
            </h2>
            <div className="gallery">
              <Thumbs photos={g.photos} onOpen={(i) => setOpen({ key: null, i: flat.indexOf(g.photos[i]) })} />
            </div>
          </section>
        ))}

      {view === 'schedule' &&
        groups.map((g) => (
          <section key={g.key} className="stack">
            <h2 className="section-title" style={{ color: g.color, marginBottom: 0 }}>{g.title}</h2>
            {g.sub.map((s) => (
              <div key={s.key} className="stack" style={{ gap: 6 }}>
                {s.title && <div className="xs muted" style={{ fontWeight: 650 }}>{s.title}</div>}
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
