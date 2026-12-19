import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, ExternalLink, QrCode, X } from 'lucide-react';
import { shortName, useAuth } from '../lib/api';
import { useVjw, VJW_URL } from '../lib/vjw';

/** 홈의 Visit Japan Web 배너. 로그인한 사람에게만, 본인 QR만 보인다 */
export function VjwEntry() {
  const auth = useAuth();
  return auth ? <VjwBanner key={auth.member} member={auth.member} /> : null;
}

function VjwBanner({ member }: { member: string }) {
  const vjw = useVjw(member);
  const [open, setOpen] = useState(false);
  const sub = vjw.image
    ? `${shortName(member)}의 입국심사·세관 QR 열기`
    : vjw.image === null
      ? '내 입국 QR 등록하기'
      : vjw.failed
        ? 'QR을 불러오지 못했어요'
        : '확인 중…';

  return (
    <>
      <button type="button" className="vjw-banner" onClick={() => setOpen(true)}>
        <QrCode size={28} aria-hidden="true" />
        <span>
          <b>Visit Japan Web</b>
          <small>{sub}</small>
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      {open && <VjwSheet member={member} vjw={vjw} onClose={() => setOpen(false)} />}
    </>
  );
}

/** 실제 VJW의 QR 화면을 따라 한 전체 화면. 스캔이 잘 되도록 테마와 상관없이 흰 배경 */
function VjwSheet({ member, vjw, onClose }: { member: string; vjw: ReturnType<typeof useVjw>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void run(() => vjw.save(file));
  };

  return createPortal(
    <div className="vjw" role="dialog" aria-modal="true" aria-label="Visit Japan Web" data-no-ptr>
      <header className="vjw-head">
        <b>Visit Japan Web</b>
        <button type="button" onClick={onClose} aria-label="닫기">
          <X size={24} />
        </button>
      </header>
      <h2 className="vjw-title">출입국 심사 및 세관 신고 QR 코드</h2>
      <div className="vjw-body">
        {vjw.image ? (
          <img className="vjw-qr" src={vjw.image} alt={`${member}의 Visit Japan Web QR 코드`} />
        ) : (
          <div className="vjw-empty">
            <QrCode size={64} aria-hidden="true" />
            <p>
              {vjw.image === null
                ? 'Visit Japan Web의 QR 화면을 캡처해서 올리면 QR 부분만 잘라 저장해요.'
                : vjw.failed
                  ? 'QR을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'
                  : '불러오는 중…'}
            </p>
          </div>
        )}
        <div className="vjw-name">{member}</div>
        {error && (
          <p className="vjw-error" role="alert">
            {error}
          </p>
        )}
        <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
        <button type="button" className="vjw-btn" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? '처리 중…' : vjw.image ? 'QR 이미지 바꾸기' : 'QR 이미지 올리기'}
        </button>
        <a className="vjw-btn outline" href={VJW_URL} target="_blank" rel="noreferrer">
          Visit Japan Web 열기 <ExternalLink size={16} />
        </a>
        {vjw.image && (
          <button type="button" className="vjw-delete" disabled={busy} onClick={() => confirm('등록한 QR을 삭제할까요?') && void run(vjw.remove)}>
            QR 삭제
          </button>
        )}
        <p className="vjw-note">QR은 로그인한 본인에게만 보여요.</p>
      </div>
    </div>,
    document.body,
  );
}
