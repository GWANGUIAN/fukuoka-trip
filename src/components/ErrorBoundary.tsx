import { Component, type ReactNode } from 'react';

interface Props {
  /** 바뀌면 오류 화면을 걷어낸다 (탭 이동) */
  resetKey: string;
  children: ReactNode;
}

/**
 * 화면 하나의 오류가 앱 전체를 빈 화면으로 만들지 않게 막는다.
 * 지도 인증이 실패한 상태에서 마커를 치우면 구글 지도가 오류를 던지는데, 한 번 다시 그리면 정상이라 자동 복구한다.
 */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  private retriedAt = 0;

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    const now = Date.now();
    // 곧바로 또 실패하면 반복하지 않고 오류 화면을 남긴다. (같은 순간의 여러 오류는 한 번으로 친다)
    if (now - this.retriedAt > 1000) {
      this.retriedAt = now;
      this.setState({ failed: false });
    }
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page">
        <div className="card stack">
          <b>화면을 표시하지 못했어요</b>
          <div className="small muted">아래 탭으로 다른 화면에 가거나 새로고침해 주세요.</div>
          <button className="btn primary big" onClick={() => window.location.reload()}>새로고침</button>
        </div>
      </div>
    );
  }
}
