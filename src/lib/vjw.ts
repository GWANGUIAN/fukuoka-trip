import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './api';
import { scanQr } from './qr';

export const VJW_URL = 'https://www.vjw.digital.go.jp/';

// 입국장에서 인터넷이 안 될 수 있어 내 QR은 기기에 사본을 둔다 (로그아웃 시 api.ts에서 삭제)
const CACHE = 'fk-vjw';

function readCache(member: string): string | null | undefined {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) ?? 'null') as { member: string; image: string | null } | null;
    return c?.member === member ? c.image : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(member: string, image: string | null) {
  try {
    localStorage.setItem(CACHE, JSON.stringify({ member, image }));
  } catch {
    /* 저장 공간이 없으면 온라인에서만 보인다 */
  }
}

/** 로그인한 본인의 QR. image: undefined = 확인 중, null = 미등록 */
export function useVjw(member: string) {
  const [image, setImage] = useState(() => readCache(member));
  const [failed, setFailed] = useState(false);

  const apply = useCallback(
    (value: string | null) => {
      writeCache(member, value);
      setImage(value);
      setFailed(false);
    },
    [member],
  );

  useEffect(() => {
    let alive = true;
    setImage(readCache(member));
    apiFetch<{ image: string | null }>('/vjw/me')
      .then((r) => alive && apply(r.image))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [member, apply]);

  const save = async (file: File) => {
    const form = new FormData();
    form.append('image', await cropQr(file), 'qr.png');
    apply((await apiFetch<{ image: string | null }>('/vjw/me', { method: 'PUT', body: form })).image);
  };
  const remove = async () => apply((await apiFetch<{ image: string | null }>('/vjw/me', { method: 'DELETE' })).image);

  return { image, failed, save, remove };
}

/** 스크린샷에서 QR 부분만 여백을 두고 잘라 PNG로 */
async function cropQr(file: File): Promise<Blob> {
  const { canvas: src, location: l } = await scanQr(file);
  const corners = [l.topLeftCorner, l.topRightCorner, l.bottomLeftCorner, l.bottomRightCorner];
  const xs = corners.map((p) => p.x);
  const ys = corners.map((p) => p.y);
  const side = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const pad = side * 0.04;
  const size = Math.round(side + pad * 2);

  const out = document.createElement('canvas');
  out.width = out.height = size;
  const o = out.getContext('2d')!;
  o.fillStyle = '#fff';
  o.fillRect(0, 0, size, size);
  o.drawImage(src, Math.min(...xs) - pad, Math.min(...ys) - pad, size, size, 0, 0, size, size);
  const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png'));
  if (!blob) throw new Error('이미지 변환에 실패했어요');
  return blob;
}
