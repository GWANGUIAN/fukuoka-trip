// 일정 → 캘린더 이벤트(구글 캘린더 링크 · .ics). DOM 없이 동작해서 vite.config.ts에서도 쓴다.
import { placeMap } from '../data/places';
import type { Day, ScheduleItem } from '../data/types';
import { placeUrl } from './placeUrl';

const SITE_URL = 'https://gwanguian.github.io/fukuoka-trip/';
/** 일본 시간 = UTC+9 */
const JST_OFFSET = 9 * 60;
/** "HH:MM"이 아닌 시간 문구의 기본 시간대 */
const VAGUE_TIMES: Record<string, [number, number]> = {
  오후: [13 * 60, 17 * 60],
  밤: [19 * 60, 22 * 60],
};

export interface CalEvent {
  id: string;
  title: string;
  /** YYYY-MM-DD (일본 날짜) */
  date: string;
  /** 자정부터의 분. 없으면 종일 일정 */
  time?: { start: number; end: number };
  location: string;
  description: string;
}

const toMinutes = (t?: string) => {
  const m = t?.match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** 종료: 제목의 "(~15:00)" → 다음 일정 시작(3시간 이내) → 1시간 */
function eventTime(day: Day, item: ScheduleItem): CalEvent['time'] {
  const start = toMinutes(item.time);
  if (start === null) {
    const range = VAGUE_TIMES[item.time ?? ''];
    return range && { start: range[0], end: range[1] };
  }
  const written = toMinutes(item.title.match(/~(\d{1,2}:\d{2})/)?.[1]);
  if (written !== null && written > start) return { start, end: written };
  const next = day.items
    .slice(day.items.indexOf(item) + 1)
    .map((i) => toMinutes(i.time))
    .find((t) => t !== null && t > start);
  return { start, end: next != null && next - start <= 180 ? next : start + 60 };
}

export function calendarEvent(day: Day, item: ScheduleItem): CalEvent {
  const places = item.places.map((id) => placeMap[id]).filter(Boolean);
  const first = places[0];
  const description = [
    item.note,
    ...places.map((p) => `${p.name} ${placeUrl(p)}`),
    `일정 보기 ${SITE_URL}#/schedule?day=${day.day}`,
  ]
    .filter(Boolean)
    .join('\n');
  return {
    id: item.id,
    title: item.title,
    date: day.date,
    time: eventTime(day, item),
    location: first ? (first.address ?? first.nameJa ?? first.name) : '',
    description,
  };
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const dateOnly = (date: string, addDays = 0) => stamp(new Date(Date.parse(`${date}T00:00:00Z`) + addDays * 86_400_000)).slice(0, 8);
const utc = (date: string, minutes: number) => stamp(new Date(Date.parse(`${date}T00:00:00Z`) + (minutes - JST_OFFSET) * 60_000));

/** 안드로이드 캘린더 앱에 넘길 시작·종료(epoch ms). 종일 일정은 UTC 자정 기준 */
export function eventRange(e: CalEvent) {
  const midnight = Date.parse(`${e.date}T00:00:00Z`);
  if (!e.time) return { begin: midnight, end: midnight + 86_400_000, allDay: true };
  const at = (minutes: number) => midnight + (minutes - JST_OFFSET) * 60_000;
  return { begin: at(e.time.start), end: at(e.time.end), allDay: false };
}

/**
 * 웹에서 삼성 캘린더 작성 화면을 여는 Chrome intent 링크 (시험용).
 * Chrome은 BROWSABLE을 허용한 화면만 열어서 폰에 따라 안 열릴 수 있다 → 그땐 fallback 주소로 돌아온다.
 */
export function samsungIntentUrl(e: CalEvent, fallback: string): string {
  const { begin, end, allDay } = eventRange(e);
  const extras = [
    `S.title=${encodeURIComponent(e.title)}`,
    `S.eventLocation=${encodeURIComponent(e.location)}`,
    `S.description=${encodeURIComponent(e.description)}`,
    `l.beginTime=${begin}`,
    `l.endTime=${end}`,
    `B.allDay=${allDay}`,
    `S.browser_fallback_url=${encodeURIComponent(fallback)}`,
  ];
  return `intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.item/event;package=com.samsung.android.calendar;${extras.join(';')};end`;
}

export function googleCalendarUrl(e: CalEvent): string {
  const dates = e.time ? `${utc(e.date, e.time.start)}/${utc(e.date, e.time.end)}` : `${dateOnly(e.date)}/${dateOnly(e.date, 1)}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates, details: e.description, location: e.location, ctz: 'Asia/Tokyo' });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const escapeText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** RFC 5545: 한 줄은 75바이트까지, 넘으면 공백으로 시작하는 다음 줄로 */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 75) {
      out += '\r\n ';
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
}

export function icsText(e: CalEvent, now = new Date()): string {
  const when = e.time
    ? [`DTSTART:${utc(e.date, e.time.start)}`, `DTEND:${utc(e.date, e.time.end)}`]
    : [`DTSTART;VALUE=DATE:${dateOnly(e.date)}`, `DTEND;VALUE=DATE:${dateOnly(e.date, 1)}`];
  const alarm = e.time ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(e.title)}`, 'TRIGGER:-PT30M', 'END:VALARM'] : [];
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//fukuoka-trip//KO',
    'BEGIN:VEVENT',
    `UID:${e.id}@fukuoka-trip`,
    `DTSTAMP:${stamp(now)}`,
    ...when,
    `SUMMARY:${escapeText(e.title)}`,
    ...(e.location ? [`LOCATION:${escapeText(e.location)}`] : []),
    `DESCRIPTION:${escapeText(e.description)}`,
    ...alarm,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map(fold)
    .join('\r\n')
    .concat('\r\n');
}
