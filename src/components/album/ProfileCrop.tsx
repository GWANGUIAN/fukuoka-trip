import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { saveProfile } from '../../lib/profiles';

type Position = { x: number; y: number };
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function ProfileCrop({ file, onClose }: { file: File; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; position: Position } | null>(null);
  const [image, setImage] = useState<ImageBitmap | null>(null);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState<Position>({ x: 0.5, y: 0.5 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current?.showModal();
    let active = true;
    let bitmap: ImageBitmap | null = null;
    createImageBitmap(file, { imageOrientation: 'from-image' }).then(result => {
      bitmap = result;
      if (active) setImage(result); else result.close();
    }).catch(() => { if (active) setError('사진을 열지 못했어요. 다른 이미지를 선택해 주세요.'); });
    return () => { active = false; bitmap?.close(); };
  }, [file]);

  const side = image ? Math.min(image.width, image.height) / zoom : 0;
  useEffect(() => {
    if (!image || !canvas.current) return;
    const context = canvas.current.getContext('2d');
    context?.drawImage(image, (image.width - side) * position.x, (image.height - side) * position.y, side, side, 0, 0, 512, 512);
  }, [image, side, position]);

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current || !image) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - drag.current.x) * side / rect.width;
    const dy = (event.clientY - drag.current.y) * side / rect.height;
    setPosition({
      x: image.width > side ? clamp(drag.current.position.x - dx / (image.width - side)) : 0.5,
      y: image.height > side ? clamp(drag.current.position.y - dy / (image.height - side)) : 0.5,
    });
  };
  const save = async () => {
    if (!image || !canvas.current) return;
    setBusy(true); setError('');
    try {
      const output = document.createElement('canvas');
      output.width = output.height = 256;
      output.getContext('2d')!.drawImage(canvas.current, 0, 0, 256, 256);
      let blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, 'image/webp', 0.8));
      if (!blob || blob.type !== 'image/webp') blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, 'image/jpeg', 0.8));
      if (!blob) throw new Error('사진을 변환하지 못했어요');
      await saveProfile(blob);
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : '사진을 저장하지 못했어요'); }
    finally { setBusy(false); }
  };
  return createPortal(<dialog ref={dialog} className="profile-crop-dialog" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
    <div className="profile-crop-head"><h2>프로필 사진 편집</h2><button type="button" disabled={busy} onClick={onClose}>취소</button></div>
    <p>사진을 움직여 정사각형 영역을 선택해 주세요.</p>
    <canvas ref={canvas} width={512} height={512} className="profile-crop-preview" aria-label="선택한 프로필 사진 영역 미리보기" onPointerDown={e => { if (!image || busy) return; drag.current = { x: e.clientX, y: e.clientY, position }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
    {!image && !error && <p role="status">사진을 불러오는 중…</p>}
    <div className="profile-crop-controls">
      <label>확대 <input type="range" min="1" max="3" step="0.01" value={zoom} disabled={!image || busy} onChange={e => setZoom(Number(e.target.value))} /></label>
      <label>가로 위치 <input type="range" min="0" max="1" step="0.01" value={position.x} disabled={!image || busy || image.width <= side} onChange={e => setPosition(p => ({ ...p, x: Number(e.target.value) }))} /></label>
      <label>세로 위치 <input type="range" min="0" max="1" step="0.01" value={position.y} disabled={!image || busy || image.height <= side} onChange={e => setPosition(p => ({ ...p, y: Number(e.target.value) }))} /></label>
    </div>
    {error && <p className="profile-error" role="alert">{error}</p>}
    <button className="btn primary profile-crop-save" type="button" disabled={!image || busy} onClick={() => void save()}>{busy ? '저장 중…' : '이 사진으로 저장'}</button>
  </dialog>, document.body);
}
