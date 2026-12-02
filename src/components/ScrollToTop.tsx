import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** 탭을 옮기면 맨 위에서 시작. layout effect라 각 화면의 effect(일정 탭의 현재 일정 스크롤 등)보다 먼저 실행된다 */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
