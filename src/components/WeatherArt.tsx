import { useId } from 'react';

/** Compact, self-contained illustrations for Open-Meteo weather codes. */
export function WeatherArt({ code, isDay = true, size = 40 }: { code: number; isDay?: boolean; size?: number }) {
  const id = useId().replace(/:/g, '');
  const clear = code === 0;
  const partly = code > 0 && code <= 2;
  const fog = code === 45 || code === 48;
  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const storm = code >= 95;
  const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
  const showSun = clear || partly;
  return (
    <svg className="wx-art" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}sun`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe990"/><stop offset="1" stopColor="#ff9e48"/></linearGradient>
        <linearGradient id={`${id}cloud`} x1="0" y1="0" x2="0.8" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#b8d7ed"/></linearGradient>
      </defs>
      {showSun && (isDay ? <g className="wx-art-sun"><circle cx={clear ? 32 : 38} cy={clear ? 30 : 24} r="13" fill={`url(#${id}sun)`}/><circle cx={clear ? 32 : 38} cy={clear ? 30 : 24} r="18" fill="none" stroke="#ffc96d" strokeWidth="2" strokeDasharray="2 5"/></g> : <path d="M43 9a15 15 0 1 0 12 23A14 14 0 0 1 43 9Z" fill="#ffdb82"/>)}
      {!clear && <path d="M17 43c-7 0-11-4-11-10s5-10 11-10c2-8 9-12 16-12 8 0 14 5 16 12 6 0 10 4 10 10s-5 10-11 10H17Z" fill={`url(#${id}cloud)`} transform={partly ? 'translate(-4 9) scale(.85)' : ''}/>}
      {rain && <g stroke="#56aee6" strokeWidth="3.5" strokeLinecap="round"><path d="m21 48-2 5M33 48l-2 5M45 48l-2 5"/></g>}
      {snow && <g fill="#6db8e8"><circle cx="20" cy="51" r="2.5"/><circle cx="32" cy="53" r="2.5"/><circle cx="44" cy="51" r="2.5"/></g>}
      {storm && <path d="m34 39-8 12h6l-2 9 10-14h-6l3-7Z" fill="#ffc957"/>}
      {fog && <g stroke="#8fb5ce" strokeWidth="3" strokeLinecap="round"><path d="M14 48h36M20 54h25"/></g>}
    </svg>
  );
}
