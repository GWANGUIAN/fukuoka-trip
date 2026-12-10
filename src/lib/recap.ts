import { trip } from '../data/trip';
import { placeMap } from '../data/places';
import type { Day, Place } from '../data/types';
import type { Photo } from './photos';
import type { Expense } from './settle';
import type { PhotoLike } from './photoLikes';

export type RecapSlide =
  | { type: 'intro' | 'end' }
  | { type: 'day'; day: Day; places: Place[] }
  | { type: 'photo'; day: Day; photo: Photo }
  | { type: 'favorite'; photo: Photo; count: number; commentCount: number }
  | { type: 'expenses'; yen: number; won: number; pending: boolean };

/** The flight's schedule is Japan local time, regardless of the device time zone. */
export function recapOpensAt(): number | null {
  const flight = trip.flights.find((f) => f.direction === '오는 편');
  if (!flight || !/^\d{4}-\d{2}-\d{2}$/.test(flight.date) || !/^\d{2}:\d{2}$/.test(flight.depTime)) return null;
  const departure = Date.parse(`${flight.date}T${flight.depTime}:00+09:00`);
  return Number.isFinite(departure) ? departure - 3 * 60 * 60 * 1000 : null;
}

function photosForDay(photos: Photo[], day: Day): Photo[] {
  const candidates = photos.filter((p) => p.day === day.day || (p.day == null && p.takenAt?.slice(0, 10) === day.date))
    .sort((a, b) => (a.takenAt ?? a.createdAt).localeCompare(b.takenAt ?? b.createdAt) || a.id.localeCompare(b.id));
  const selected: Photo[] = [];
  const places = new Set<string>();
  for (const photo of candidates) {
    const key = photo.placeId ?? photo.locationName;
    if (key && !places.has(key)) { selected.push(photo); places.add(key); }
    if (selected.length === 3) return selected;
  }
  for (const photo of candidates) {
    if (!selected.includes(photo)) selected.push(photo);
    if (selected.length === 3) break;
  }
  return selected.sort((a, b) => (a.takenAt ?? a.createdAt).localeCompare(b.takenAt ?? b.createdAt) || a.id.localeCompare(b.id));
}

export function makeRecap(photos: Photo[], expenses: Expense[], pending: boolean, reactions: PhotoLike[] = []): RecapSlide[] {
  const slides: RecapSlide[] = [{ type: 'intro' }];
  for (const day of trip.days) {
    const seen = new Set<string>();
    const places = day.items.flatMap((item) => item.places).flatMap((id) => {
      const place = placeMap[id];
      if (!place || seen.has(id)) return [];
      seen.add(id);
      return [place];
    });
    slides.push({ type: 'day', day, places });
    for (const photo of photosForDay(photos, day)) slides.push({ type: 'photo', day, photo });
  }
  const ranked = reactions.filter((r) => r.count + (r.commentCount ?? 0) > 0 && photos.some((p) => p.id === r.photoId))
    .sort((a, b) => (b.count + (b.commentCount ?? 0)) - (a.count + (a.commentCount ?? 0)) || a.photoId.localeCompare(b.photoId));
  const winner = ranked[0];
  const favorite = winner && photos.find((p) => p.id === winner.photoId);
  if (winner && favorite) slides.push({ type: 'favorite', photo: favorite, count: winner.count, commentCount: winner.commentCount ?? 0 });
  if (expenses.length) slides.push({ type: 'expenses', yen: expenses.filter((e) => e.currency === 'JPY').reduce((n, e) => n + e.amount, 0), won: expenses.filter((e) => e.currency === 'KRW').reduce((n, e) => n + e.amount, 0), pending });
  slides.push({ type: 'end' });
  return slides;
}
