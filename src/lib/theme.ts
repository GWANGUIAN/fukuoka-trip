import { useEffect } from 'react';
import { useLocalStorage } from './storage';

export type ThemeMode = 'system' | 'light' | 'dark';

// index.html의 첫 페인트용 스크립트도 같은 키·색을 쓴다
const KEY = 'fk-theme';
const THEME_COLOR = { light: '#FFFFFF', dark: '#14181F' };
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function readMode(): ThemeMode {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme(mode: ThemeMode) {
  const theme = mode === 'system' ? (darkQuery.matches ? 'dark' : 'light') : mode;
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', THEME_COLOR[theme]));
}

/** '시스템' 설정일 때 기기의 다크 모드 전환을 따라간다 */
export function initTheme() {
  applyTheme(readMode());
  darkQuery.addEventListener('change', () => applyTheme(readMode()));
}

export function useTheme() {
  const [mode, setMode] = useLocalStorage<ThemeMode>(KEY, 'system');
  useEffect(() => {
    applyTheme(mode);
  }, [mode]);
  return [mode, setMode] as const;
}
