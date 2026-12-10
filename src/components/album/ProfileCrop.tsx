import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { saveProfile } from '../../lib/profiles';

type Crop = { x: number; y: number; size: number };
type Corner = 'nw' | 'ne' | 'sw' | 'se';
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function ProfileCrop({ file, onClose }: { file: File; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; crop: Crop; corner?: Corner } | null>(null);
  const [image, setImage] = useState<ImageBitmap | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current?.showModal();
    let active = true;
    let bitmap: ImageBitmap | null = null;
    createImageBitmap(file, { imageOrientation: 'from-image' }).then(result => {
      bitmap = result;
      if (active) {
        const size = Math.min(result.width, result.height) * 0.8;
        setCrop({ x: (result.width - size) / 2, y: (result.height - size) / 2, size });
        setImage(result);
      } else result.close();
    }).catch(() => { if (active) setError('사진을 열지 못했어요. 다른 이미지를 선택해 주세요.'); });
    return () => { active = false; bitmap?.close(); };
  }, [file]);

  useEffect(() => {
    if (!image || !canvas.current) return;
    const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
    canvas.current.width = Math.round(image.width * scale);
    canvas.current.height = Math.round(image.height * scale);
    canvas.current.getContext('2d')?.drawImage(image, 0, 0, canvas.current.width, canvas.current.height);
  }, [image]);

  const start = (event: PointerEvent<HTMLDivElement>, corner?: Corner) => {
    if (!crop || busy) return;
    event.preventDefault();
    event.stopPropagation();
    drag.current = { x: event.clientX, y: event.clientY, crop, corner };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !image || !canvas.current) return;
    const rect = canvas.current.getBoundingClientRect();
    const dx = (event.clientX - drag.current.x) * image.width / rect.width;
    const dy = (event.clientY - drag.current.y) * image.height / rect.height;
    const initial = drag.current.crop;
    const corner = drag.current.corner;
    if (!corner) {
      setCrop({ ...initial, x: clamp(initial.x + dx, 0, image.width - initial.size), y: clamp(initial.y + dy, 0, image.height - initial.size) });
      return;
    }
    const west = corner.includes('w');
    const north = corner.includes('n');
    const anchorX = west ? initial.x + initial.size : initial.x;
    const anchorY = north ? initial.y + initial.size : initial.y;
    const delta = ((west ? -dx : dx) + (north ? -dy : dy)) / 2;
    const maxSize = Math.min(west ? anchorX : image.width - anchorX, north ? anchorY : image.height - anchorY);
    const size = clamp(initial.size + delta, Math.min(image.width, image.height) * 0.1, maxSize);
    setCrop({ x: west ? anchorX - size : anchorX, y: north ? anchorY - size : anchorY, size });
  };
  const adjust = (action: 'left' | 'right' | 'up' | 'down' | 'smaller' | 'larger') => {
    if (!image) return;
    setCrop(current => {
      if (!current) return current;
      const step = Math.min(image.width, image.height) * 0.05;
      if (action === 'smaller' || action === 'larger') {
        const size = clamp(current.size + (action === 'larger' ? step : -step), Math.min(image.width, image.height) * 0.1, Math.min(image.width, image.height));
        return { size, x: clamp(current.x + (current.size - size) / 2, 0, image.width - size), y: clamp(current.y + (current.size - size) / 2, 0, image.height - size) };
      }
      return { ...current, x: clamp(current.x + (action === 'left' ? -step : action === 'right' ? step : 0), 0, image.width - current.size), y: clamp(current.y + (action === 'up' ? -step : action === 'down' ? step : 0), 0, image.height - current.size) };
    });
  };
  const save = async () => {
    if (!image || !crop) return;
    setBusy(true); setError('');
    try {
      const output = document.createElement('canvas');
      output.width = output.height = 256;
      output.getContext('2d')!.drawImage(image, crop.x, crop.y, crop.size, crop.size, 0, 0, 256, 256);
      let blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, 'image/webp', 0.8));
      if (!blob || blob.type !== 'image/webp') blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, 'image/jpeg', 0.8));
      if (!blob) throw new Error('사진을 변환하지 못했어요');
      await saveProfile(blob);
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : '사진을 저장하지 못했어요'); }
    finally { setBusy(false); }
  };
  return createPortal(<dialog ref={dialog} className="profile-crop-dialog" aria-labelledby="profile-crop-title" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
    <div className="profile-crop-head"><h2 id="profile-crop-title">프로필 사진 편집</h2><button type="button" disabled={busy} onClick={onClose}>취소</button></div>
    <p>상자를 움직이거나 모서리를 끌어 사진 영역을 선택해 주세요.</p>
    {image && crop && <div className="profile-crop-stage" style={{ aspectRatio: `${image.width} / ${image.height}` }}>
      <canvas ref={canvas} className="profile-crop-image" aria-label="선택한 원본 사진" />
      <div className="profile-crop-box" style={{ left: `${crop.x / image.width * 100}%`, top: `${crop.y / image.height * 100}%`, width: `${crop.size / image.width * 100}%`, height: `${crop.size / image.height * 100}%` }} onPointerDown={e => start(e)} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        {(['nw', 'ne', 'sw', 'se'] as Corner[]).map(corner => <div key={corner} className={`profile-crop-handle ${corner}`} onPointerDown={e => start(e, corner)} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />)}
      </div>
    </div>}
    {!image && !error && <p role="status">사진을 불러오는 중…</p>}
    <div className="profile-crop-tools" role="group" aria-label="선택 영역 조절">
      {([['left', '←', '왼쪽으로 이동'], ['up', '↑', '위로 이동'], ['down', '↓', '아래로 이동'], ['right', '→', '오른쪽으로 이동'], ['smaller', '−', '영역 축소'], ['larger', '+', '영역 확대']] as const).map(([action, label, title]) => <button key={action} type="button" disabled={!image || busy} aria-label={title} title={title} onClick={() => adjust(action)}>{label}</button>)}
    </div>
    {error && <p className="profile-error" role="alert">{error}</p>}
    <button className="profile-crop-save" type="button" disabled={!image || busy} onClick={() => void save()}>{busy ? '저장 중…' : '이 사진으로 저장'}</button>
  </dialog>, document.body);
}
