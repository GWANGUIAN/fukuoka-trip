import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { trip } from './src/data/trip';
import { calendarEvent, icsText } from './src/lib/calendar';

const APP_NAME = '지연이와 아이들의 후쿠오카 여행';

/** 푸시 알림용: 빌드 때 할 일 목록·여행 기간·항공편을 notify.json으로 내보내 Worker cron이 읽게 한다 */
function notifyJson(): Plugin {
  return {
    name: 'notify-json',
    generateBundle() {
      const todos = trip.todos.map(({ id, date, title, note, url }) => ({ id, date, title, note, url }));
      // 여행 기간(기상특보·지진 알림)과 항공편(인천공항 실시간 알림)도 함께
      const flights = trip.flights.map(({ code, date, direction, depTime, depAirport, arrTime, arrAirport }) => ({ code, date, direction, depTime, depAirport, arrTime, arrAirport }));
      const data = { title: trip.title, updatedAt: trip.updatedAt, startDate: trip.startDate, endDate: trip.endDate, todos, flights };
      this.emitFile({ type: 'asset', fileName: 'notify.json', source: JSON.stringify(data, null, 2) });
    },
  };
}

/** 일정별 캘린더 파일 ics/<일정id>.ics */
function calendarFiles(): Plugin {
  return {
    name: 'calendar-files',
    generateBundle() {
      for (const day of trip.days) {
        for (const item of day.items) {
          this.emitFile({ type: 'asset', fileName: `ics/${item.id}.ics`, source: icsText(calendarEvent(day, item)) });
        }
      }
    },
  };
}

export default defineConfig({
  base: '/fukuoka-trip/',
  plugins: [
    react(),
    notifyJson(),
    calendarFiles(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon-32.png', 'apple-touch-icon.png', 'og-image.png'],
      manifest: {
        name: APP_NAME,
        short_name: '후쿠오카 여행',
        description: '수빈 · 지연 · 광의의 2027 후쿠오카 2박 3일 여행 일정',
        lang: 'ko',
        theme_color: '#F2F4F7',
        background_color: '#F2F4F7',
        display: 'standalone',
        start_url: '/fukuoka-trip/',
        scope: '/fukuoka-trip/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,ico,svg}', 'whisky/*.webp', 'conbini/*.webp', 'ics/*.ics'],
        navigateFallback: 'index.html',
        // .ics는 앱 화면이 아니라 파일 그대로 열어야 한다
        navigateFallbackDenylist: [/\.ics$/],
        // 여행지 사진은 용량이 커서 프리캐시 대신 본 만큼만 캐시
        runtimeCaching: [
          {
            urlPattern: /\/spots\/.*\.webp$/,
            handler: 'CacheFirst',
            options: { cacheName: 'spot-images', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 90 } },
          },
        ],
        // 푸시 수신·알림 클릭 처리 (public/push-sw.js)
        importScripts: ['push-sw.js'],
      },
    }),
  ],
});
