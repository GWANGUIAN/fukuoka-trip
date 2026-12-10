import { useState } from 'react';

// 카카오페이 계좌송금 앱링크 — 받는 계좌는 카카오페이에서 직접 입력한다
const sendUrl = (krw: number) => `kakaopay://money/to/bank?amount=${krw}`;

// 앱 링크는 카카오톡이 있는 휴대폰에서만 열린다 (아이패드는 UA가 Macintosh)
const isMobile = () =>
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** 카카오페이 공식 송금 버튼. 누르면 금액을 복사하고 카카오페이 송금 화면을 연다 */
export function KakaoPayButton({ krw }: { krw: number }) {
  const [copied, setCopied] = useState(false);
  if (!isMobile()) return <div className="xs faint kpay-row">휴대폰에서 카카오페이로 송금할 수 있어요</div>;

  const copy = () => {
    navigator.clipboard?.writeText(String(krw)).then(
      () => setCopied(true),
      () => {},
    );
  };

  return (
    <div className="kpay-row">
      {copied && <span className="xs muted">{krw.toLocaleString('ko-KR')}원 복사됨</span>}
      <a className="kpay-btn" href={sendUrl(krw)} onClick={copy}>
        <img src={`${import.meta.env.BASE_URL}kakaopay/btn_send_small.png`} width={140} height={40} alt="카카오페이 송금" />
      </a>
    </div>
  );
}
