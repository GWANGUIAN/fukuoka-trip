import { useEffect, useSyncExternalStore } from 'react';
import { apiFetch, getAuth } from './api';

let profiles: Record<string, string> = {};
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
function update(value: Record<string, string>) { profiles = value; listeners.forEach(fn => fn()); }
export function refreshProfiles() {
  if (!getAuth()) return;
  loading ??= apiFetch<{ profiles: Record<string, string> }>('/profiles').then(data => update(data.profiles)).catch(() => {}).finally(() => { loading = null; });
  return loading;
}
export function useProfiles() {
  const value = useSyncExternalStore(subscribe, () => profiles);
  useEffect(() => { void refreshProfiles(); }, []);
  return value;
}
export async function saveProfile(image?: Blob) {
  const form = new FormData();
  if (image) form.append('image', image, 'profile');
  const result = await apiFetch<{ profiles: Record<string, string> }>('/profiles/me', image ? { method: 'PUT', body: form } : { method: 'DELETE' });
  update(result.profiles);
}
