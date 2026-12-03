import { apiFetch } from './api';

export interface StampRecord { member: string; placeId: string; earnedAt: string }
export const STAMPS_CHANGED = 'fk-stamps-change';

export async function getStamps() {
  return (await apiFetch<{ stamps: StampRecord[] }>('/stamps')).stamps;
}

export async function collectStamp(placeId: string) {
  if (!navigator.onLine) throw new Error('인터넷에 연결한 뒤 다시 시도해 주세요');
  if (!navigator.geolocation) throw new Error('이 기기에서는 위치 확인을 사용할 수 없어요');
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, (error) => {
      reject(new Error(error.code === 1 ? '위치 권한을 허용한 뒤 다시 시도해 주세요' : '현재 위치를 확인하지 못했어요. 잠시 후 다시 시도해 주세요'));
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  });
  const { latitude, longitude, accuracy } = position.coords;
  const result = await apiFetch<{ stamp: StampRecord }>('/stamps', {
    method: 'POST', body: JSON.stringify({ placeId, lat: latitude, lng: longitude, accuracy, timestamp: position.timestamp }),
  });
  window.dispatchEvent(new Event(STAMPS_CHANGED));
  return result.stamp;
}
