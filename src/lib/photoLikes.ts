import { useEffect, useState } from 'react';
import { apiFetch } from './api';

export interface PhotoLike { photoId: string; count: number; liked: boolean; commentCount?: number }

export async function fetchPhotoLikes(): Promise<PhotoLike[]> {
  return (await apiFetch<{ likes: PhotoLike[] }>('/photo-likes')).likes;
}

export function usePhotoLikes() {
  const [likes, setLikes] = useState<PhotoLike[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    fetchPhotoLikes().then((data) => { if (active) setLikes(data); })
      .catch(() => { if (active) setError('좋아요를 불러오지 못했어요.'); });
    return () => { active = false; };
  }, []);
  const toggle = async (photoId: string) => {
    if (busy || !likes) return;
    const liked = likes.some((item) => item.photoId === photoId && item.liked);
    setBusy(true);
    setError('');
    try {
      const result = await apiFetch<PhotoLike>(`/photos/${encodeURIComponent(photoId)}/like`, { method: liked ? 'DELETE' : 'PUT' });
      setLikes((previous) => [...(previous ?? []).filter((item) => item.photoId !== photoId), result]);
    } catch {
      setError('좋아요를 저장하지 못했어요. 연결을 확인해 주세요.');
    } finally {
      setBusy(false);
    }
  };
  return { likes, error, busy, toggle };
}
