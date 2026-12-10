import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { trip } from '../data/trip';
import type { ScheduleItem } from '../data/types';
import { calendarEvent, eventRange, googleCalendarUrl, samsungIntentUrl, type CalEvent } from '../lib/calendar';
import { Modal } from './Modal';

const APK_URL = 'https://github.com/GWANGUIAN/fukuoka-trip/releases/latest/download/fukuoka-trip.apk';

type CapWindow = Window & {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    /** DeviceCalendar = android/…/DeviceCalendarPlugin.java */
    Plugins?: { DeviceCalendar?: { addEvent: (e: Record<string, unknown>) => Promise<void> } };
  };
};

function platform() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  // 아이패드는 UA가 Macintosh
  if (/iPhone|iPad|iPod|Macintosh/i.test(ua)) return 'apple';
  return 'other';
}

/** 일정 카드의 "캘린더에 추가" 버튼 + 캘린더 고르기 시트 */
export function CalendarButton({ day, item }: { day: number; item: ScheduleItem }) {
  const [open, setOpen] = useState(false);
  const event = calendarEvent(trip.days[day - 1], item);
  const cap = (window as CapWindow).Capacitor;
  const native = cap?.isNativePlatform?.();
  const device = native ? cap?.Plugins?.DeviceCalendar : undefined;
  const os = platform();
  const base = import.meta.env.BASE_URL;

  const addToSamsung = (e: CalEvent) => {
    setOpen(false);
    device!
      .addEvent({ title: e.title, location: e.location, description: e.description, ...eventRange(e) })
      .catch((err: Error) => alert(err.message));
  };

  return (
    <>
      <button className="icon-btn cal-btn" onClick={() => setOpen(true)} aria-label={`${item.title} 캘린더에 추가`}>
        <CalendarPlus size={15} />
      </button>
      {open && (
        <Modal title="캘린더에 추가" onClose={() => setOpen(false)}>
          <div className="stack">
            <div className="small muted">{item.title}</div>
            {device && (
              <button className="cal-option" onClick={() => addToSamsung(event)}>
                <img className="samsung" src={`${base}calendar/samsung-calendar.png`} alt="" />
                삼성 캘린더
              </button>
            )}
            {os === 'android' && !native && (
              <a className="cal-option" href={samsungIntentUrl(event, window.location.href)} onClick={() => setOpen(false)}>
                <img className="samsung" src={`${base}calendar/samsung-calendar.png`} alt="" />
                삼성 캘린더 (시험)
              </a>
            )}
            {os === 'apple' && !native && (
              // iOS는 .ics 링크를 열면 파일 저장 없이 "일정 추가" 화면이 뜬다
              <a className="cal-option" href={`${base}ics/${item.id}.ics`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
                <img className="apple" src={`${base}calendar/apple-calendar.png`} alt="" />
                Apple 캘린더
              </a>
            )}
            <a className="cal-option" href={googleCalendarUrl(event)} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
              <img src={`${base}calendar/google-calendar.svg`} alt="" />
              Google 캘린더
            </a>
            {os === 'android' && !device && (
              <div className="xs faint">
                {native ? '삼성 캘린더는 새 버전 안드로이드 앱에서 추가할 수 있어요.' : '삼성 캘린더가 안 열리면 안드로이드 앱에서 추가해 주세요.'}{' '}
                <a href={APK_URL} style={{ textDecoration: 'underline' }}>앱 받기</a>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
