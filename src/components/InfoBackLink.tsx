import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

/** 정보 탭 하위 페이지의 뒤로 가기. 홈에서 들어왔으면 홈으로. */
export function InfoBackLink() {
  const fromHome = (useLocation().state as { from?: string } | null)?.from === 'home';
  return (
    <Link to={fromHome ? '/' : '/info'} className="back-link">
      <ChevronLeft size={16} /> {fromHome ? '홈' : '정보'}
    </Link>
  );
}
