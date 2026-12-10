import { useState } from 'react';
import { Calendar, CalendarPlus } from 'lucide-react';
import { trip } from '../data/trip';
import type { ScheduleItem } from '../data/types';
import { calendarEvent, googleCalendarUrl } from '../lib/calendar';
import { Modal } from './Modal';

type CapWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean } };

/** 일정 카드의 "캘린더에 추가" 버튼 + 캘린더 고르기 시트 */
export function CalendarButton({ day, item }: { day: number; item: ScheduleItem }) {
  const [open, setOpen] = useState(false);
  const event = calendarEvent(trip.days[day - 1], item);
  // 안드로이드 앱(WebView)은 .ics 파일을 열지 못한다
  const native = (window as CapWindow).Capacitor?.isNativePlatform?.();

  return (
    <>
      <button className="icon-btn cal-btn" onClick={() => setOpen(true)} aria-label={`${item.title} 캘린더에 추가`}>
        <CalendarPlus size={15} />
      </button>
      {open && (
        <Modal title="캘린더에 추가" onClose={() => setOpen(false)}>
          <div className="stack">
            <div className="small muted">{item.title}</div>
            <a className="cal-option" href={googleCalendarUrl(event)} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
              <img src={`${import.meta.env.BASE_URL}calendar/google-calendar.svg`} alt="" />
              Google 캘린더
            </a>
            {!native && (
              <a className="cal-option" href={`${import.meta.env.BASE_URL}ics/${item.id}.ics`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
                <Calendar />
                애플 · 기타 캘린더
              </a>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
