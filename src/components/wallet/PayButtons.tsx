import { useState } from 'react';

// 앱 링크로 송금 화면을 연다. 받는 사람은 송금 앱에서 직접 고른다.
// 카카오페이: 공식 계좌송금 앱링크 / 토스: 공식 문서가 없는 스킴
const kakaoPayUrl = (krw: number) => `kakaopay://money/to/bank?amount=${krw}`;
const tossUrl = (krw: number) => `supertoss://send?amount=${krw}`;

// 앱 링크는 송금 앱이 있는 휴대폰에서만 열린다 (아이패드는 UA가 Macintosh)
const isMobile = () =>
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** 카카오페이·토스 송금 버튼. 누르면 금액을 복사하고 송금 앱을 연다 */
export function PayButtons({ krw }: { krw: number }) {
  const [copied, setCopied] = useState(false);
  if (!isMobile()) return <div className="xs faint pay-row">휴대폰에서 카카오페이·토스로 송금할 수 있어요</div>;

  const copy = () => {
    navigator.clipboard?.writeText(String(krw)).then(
      () => setCopied(true),
      () => {},
    );
  };
  const base = import.meta.env.BASE_URL;

  return (
    <div className="pay-row">
      {copied && <span className="xs muted">{krw.toLocaleString('ko-KR')}원 복사됨</span>}
      <a className="pay-btn" href={kakaoPayUrl(krw)} onClick={copy}>
        <img src={`${base}kakaopay/btn_send_small.png`} width={140} height={40} alt="카카오페이 송금" />
      </a>
      <a className="pay-btn toss" href={tossUrl(krw)} onClick={copy}>
        <img src={`${base}toss/symbol-white.png`} height={20} alt="" />
        토스 송금
      </a>
    </div>
  );
}
