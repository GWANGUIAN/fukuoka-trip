import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { CardSim, Check, ChevronRight, Copy, Download, ImageUp, Info, Play } from 'lucide-react';
import { isEsimCode, isEsimDays } from '../../worker/src/esimRules';
import { trip } from '../data/trip';
import { useAuth } from '../lib/api';
import { currentTime } from '../lib/date';
import {
  codeParts,
  deviceOs,
  endIfStartedOnArrival,
  esimHours,
  esimPeriod,
  formatDateTime,
  installUrl,
  leftLabel,
  parseEsimCode,
  toLocalInput,
  useEsim,
  type Esim,
  type EsimOs,
} from '../lib/esim';
import { qrImage, scanQr } from '../lib/qr';
import { Modal } from './Modal';

/** 홈의 내 eSIM 카드. 로그인한 사람에게만, 본인 eSIM만 보인다 */
export function EsimEntry() {
  const auth = useAuth();
  return auth ? <EsimCard key={auth.member} member={auth.member} /> : null;
}

/** 남은 시간이 흐르도록 30초마다 갱신 */
function useNow() {
  const [now, setNow] = useState(currentTime);
  useEffect(() => {
    const t = setInterval(() => setNow(currentTime()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const planLabel = (e: Esim) => `${e.days}일권 · ${esimHours(e)}시간`;

function PeriodBar({ ratio }: { ratio: number }) {
  return (
    <span className="bar esim-bar" aria-hidden="true">
      <span style={{ width: `${ratio * 100}%`, background: ratio > 0.15 ? 'var(--st-confirmed)' : 'var(--st-pending)' }} />
    </span>
  );
}

function EsimCard({ member }: { member: string }) {
  const store = useEsim(member);
  const now = useNow();
  const [open, setOpen] = useState(false);
  const { esim, failed } = store;
  const period = esim ? esimPeriod(esim, now) : null;

  const title = !period ? '내 여행 eSIM' : period.left ? `${leftLabel(period.left)} 남음` : 'eSIM 사용 기간이 끝났어요';
  const sub = period
    ? `${period.left ? 'eSIM · ' : ''}${formatDateTime(period.end)}까지`
    : esim
      ? `${planLabel(esim)} · 시작 전`
      : esim === null
        ? '설치 코드 등록하고 바로 설치하기'
        : failed
          ? 'eSIM 정보를 불러오지 못했어요'
          : '확인 중…';

  return (
    <>
      <button type="button" className="card esim-card" onClick={() => setOpen(true)}>
        <span className="esim-icon"><CardSim size={22} aria-hidden="true" /></span>
        <span className="esim-card-copy">
          <b>{title}</b>
          <small>{sub}</small>
          {period && period.left > 0 && <PeriodBar ratio={period.ratio} />}
        </span>
        <ChevronRight size={18} className="faint" aria-hidden="true" />
      </button>
      {open && (
        <Modal title="내 여행 eSIM" onClose={() => setOpen(false)}>
          <EsimSheet store={store} now={now} />
        </Modal>
      )}
    </>
  );
}

function EsimSheet({ store, now }: { store: ReturnType<typeof useEsim>; now: Date }) {
  const { esim, failed, save, remove } = store;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await task();
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (esim === undefined) {
    return <p className="small muted">{failed ? 'eSIM 정보를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요.' : '불러오는 중…'}</p>;
  }

  return (
    <div className="stack esim-sheet">
      {error && <p className="small esim-error" role="alert">{error}</p>}
      {!esim || editing ? (
        <EsimForm esim={esim} busy={busy} onSave={(e) => run(() => save(e))} onCancel={editing ? () => setEditing(false) : undefined} />
      ) : (
        <>
          <PeriodPanel esim={esim} now={now} busy={busy} onStart={(startedAt) => run(() => save({ ...esim, startedAt }))} />
          {esim.startedAt ? (
            <details className="esim-fallback esim-again">
              <summary>설치 방법 다시 보기</summary>
              <InstallGuide key={esim.code} code={esim.code} />
            </details>
          ) : (
            <InstallGuide key={esim.code} code={esim.code} />
          )}
          <div className="actions esim-manage">
            <button type="button" className="btn" disabled={busy} onClick={() => setEditing(true)}>코드·기간 수정</button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => confirm('앱에 저장한 eSIM 정보를 지울까요? 폰에 설치한 eSIM은 그대로 있어요.') && void run(remove)}
            >
              삭제
            </button>
          </div>
        </>
      )}
      <p className="xs faint esim-note">활성화 코드는 로그인한 본인에게만 보여요.</p>
    </div>
  );
}

/* ───── 사용 기간 ───── */

function PeriodPanel({ esim, now, busy, onStart }: { esim: Esim; now: Date; busy: boolean; onStart: (startedAt: string | null) => void }) {
  const [input, setInput] = useState<string | null>(null);
  const period = esimPeriod(esim, now);
  const plan = endIfStartedOnArrival(esim);

  const editor = input !== null && (
    <div className="esim-start-edit">
      <input
        type="datetime-local"
        className="field"
        aria-label="사용을 시작한 시각"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button
        type="button"
        className="btn primary"
        disabled={busy || !input}
        onClick={() => {
          onStart(new Date(input).toISOString());
          setInput(null);
        }}
      >
        저장
      </button>
    </div>
  );

  return (
    <section className="card stack">
      <div className="row esim-period-head">
        <span className={`badge ${!period ? 'booked' : period.left ? 'confirmed' : 'optional'}`}>
          {!period ? '시작 전' : period.left ? '사용 중' : '기간 종료'}
        </span>
        <span className="xs faint">{planLabel(esim)}</span>
      </div>
      {period ? (
        <>
          <div className="esim-left">{period.left ? <>{leftLabel(period.left)} <small>남음</small></> : '사용 기간이 끝났어요'}</div>
          <PeriodBar ratio={period.ratio} />
          <dl className="kv-grid">
            <div><dt>시작</dt><dd>{formatDateTime(period.start)}</dd></div>
            <div><dt>종료</dt><dd>{formatDateTime(period.end)}</dd></div>
          </dl>
          {editor || (
            <div className="actions">
              <button type="button" className="btn" disabled={busy} onClick={() => setInput(toLocalInput(period.start))}>시작 시각 수정</button>
              <button type="button" className="btn" disabled={busy} onClick={() => confirm('시작 전으로 되돌릴까요?') && onStart(null)}>시작 전으로</button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="esim-left">켠 뒤 {esimHours(esim)}시간</div>
          <p className="small muted">
            도착하는 {formatDateTime(plan.start)}에 켜면 <b>{formatDateTime(plan.end)}</b>까지 쓸 수 있어요.
          </p>
          <button type="button" className="btn primary big" disabled={busy} onClick={() => onStart(now.toISOString())}>
            <Play size={15} /> 지금 켰어요 · {esimHours(esim)}시간 세기
          </button>
          {editor || (
            <button type="button" className="esim-link" onClick={() => setInput(toLocalInput(now))}>이미 켰다면 시각 직접 입력</button>
          )}
          <p className="xs faint">이 버튼은 남은 시간만 세요. eSIM은 폰 설정에서 켜야 해요.</p>
        </>
      )}
    </section>
  );
}

/* ───── 설치 ───── */

const OS_LABEL: Record<EsimOs, string> = { ios: '아이폰', android: '안드로이드' };

function InstallGuide({ code }: { code: string }) {
  const device = deviceOs();
  const [os, setOs] = useState<EsimOs>(device ?? 'android');
  const [qr, setQr] = useState('');
  const { address, activation } = codeParts(code);

  useEffect(() => {
    let alive = true;
    qrImage(code).then((src) => alive && setQr(src)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [code]);

  return (
    <section className="card stack">
      <h2 className="esim-h">폰에 설치하기</h2>
      <div className="seg wide" role="tablist" aria-label="폰 종류">
        {(['android', 'ios'] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={os === k} className={os === k ? 'on' : ''} onClick={() => setOs(k)}>
            {OS_LABEL[k]}
          </button>
        ))}
      </div>

      <div className="esim-warn small">
        <Info size={16} aria-hidden="true" />
        <span>코드는 보통 한 번만 설치할 수 있고, 설치만 해도 기간이 시작되는 상품도 있어요. 설치 전에 판매처의 개통 기준을 확인하세요.</span>
      </div>

      {device === os ? (
        <a className="btn primary big" href={installUrl(os, code)} target="_blank" rel="noreferrer">
          <Download size={16} /> 이 폰에 eSIM 설치
        </a>
      ) : (
        <p className="small muted">{OS_LABEL[os]}에서 이 화면을 열면 설치 버튼이 나와요. 다른 화면의 QR을 스캔해도 돼요.</p>
      )}

      {os === 'ios' ? (
        <>
          <ol className="esim-steps">
            <li>와이파이에 연결하고 <b>이 폰에 eSIM 설치</b>를 눌러요. (iOS 17.4 이상)</li>
            <li><b>허용</b> → <b>계속</b>을 눌러 설치를 마쳐요.</li>
            <li>일본에 도착하면 <b>설정 → 셀룰러</b>에서 여행 eSIM을 켜고, <b>셀룰러 데이터</b>를 여행 eSIM으로 바꿔요.</li>
            <li>데이터가 안 되면 여행 eSIM의 <b>데이터 로밍</b>을 켜요.</li>
          </ol>
          <Fallback title="버튼이 안 열리면" qr={qr}>
            <p>위 QR을 길게 눌러 <b>eSIM 추가</b>를 고르거나, <b>설정 → 셀룰러 → eSIM 추가 → QR 코드 사용 → 세부사항 직접 입력</b>에 두 값을 넣어요.</p>
            <CopyRow label="SM-DP+ 주소" value={address} />
            <CopyRow label="활성화 코드" value={activation} />
          </Fallback>
        </>
      ) : (
        <>
          <ol className="esim-steps">
            <li>와이파이에 연결하고 <b>이 폰에 eSIM 설치</b>를 눌러요.</li>
            <li>eSIM 추가 화면이 나오면 안내대로 <b>추가</b>해요.</li>
            <li>일본에 도착하면 <b>설정 → 연결 → SIM 관리자</b>에서 여행 eSIM을 켜고, <b>모바일 데이터</b>를 여행 eSIM으로 바꿔요.</li>
            <li>데이터가 안 되면 <b>설정 → 연결 → 모바일 네트워크</b>에서 <b>데이터 로밍</b>을 켜요.</li>
          </ol>
          <Fallback title="버튼이 안 열리면" qr={qr}>
            <p><b>설정 → 연결 → SIM 관리자 → eSIM 추가</b>에서 QR 코드 스캔을 고른 뒤, <b>활성화 코드 입력</b>에 아래 코드를 넣어요. 다른 화면에 이 QR을 띄워 스캔해도 돼요.</p>
            <CopyRow label="활성화 코드" value={code} />
          </Fallback>
        </>
      )}
    </section>
  );
}

function Fallback({ title, qr, children }: { title: string; qr: string; children: ReactNode }) {
  return (
    <details className="esim-fallback" open={!deviceOs()}>
      <summary>{title}</summary>
      <div className="stack small">
        {qr && <img className="esim-qr" src={qr} alt="eSIM 설치 QR 코드" />}
        {children}
      </div>
    </details>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});
  return (
    <div className="esim-copy">
      <span>
        <small>{label}</small>
        <code>{value}</code>
      </span>
      <button type="button" className="btn" onClick={copy} aria-label={`${label} 복사`}>
        {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? '복사됨' : '복사'}
      </button>
    </div>
  );
}

/* ───── 등록·수정 ───── */

function EsimForm({ esim, busy, onSave, onCancel }: { esim: Esim | null; busy: boolean; onSave: (e: Esim) => void; onCancel?: () => void }) {
  const [text, setText] = useState(esim?.code ?? '');
  const [address, setAddress] = useState('');
  const [activation, setActivation] = useState('');
  const [days, setDays] = useState(String(esim?.days ?? trip.days.length));
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const typed = `LPA:1$${address.trim()}$${activation.trim()}`;
  const code = parseEsimCode(text) ?? (address && activation && isEsimCode(typed) ? typed : null);
  const dayCount = Number(days);
  const validDays = isEsimDays(dayCount);

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setError('');
    try {
      const found = parseEsimCode((await scanQr(f)).text);
      if (!found) throw new Error('eSIM 설치용 QR이 아니에요');
      setText(found);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        // 코드가 바뀌면 새 eSIM이므로 사용 기간도 처음부터
        if (code && validDays) onSave({ code, days: dayCount, startedAt: code === esim?.code ? esim.startedAt : null });
      }}
    >
      <p className="small muted">구매한 곳에서 받은 <b>설치 링크</b>나 <b>활성화 코드</b>를 붙여넣거나, QR 캡처를 올려 주세요.</p>
      <label className="form-label" htmlFor="esim-code">설치 링크 또는 활성화 코드</label>
      <textarea
        id="esim-code"
        className="field esim-code"
        rows={3}
        placeholder="LPA:1$… 또는 https://…"
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <input ref={file} type="file" accept="image/*" hidden onChange={pick} />
      <button type="button" className="btn big" onClick={() => file.current?.click()}><ImageUp size={16} /> QR 캡처에서 불러오기</button>
      <details className="esim-fallback">
        <summary>주소와 코드를 따로 받았다면</summary>
        <div className="stack">
          <label className="form-label" htmlFor="esim-address">SM-DP+ 주소</label>
          <input id="esim-address" className="field" autoCapitalize="none" autoComplete="off" spellCheck={false} value={address} onChange={(e) => setAddress(e.target.value)} />
          <label className="form-label" htmlFor="esim-activation">활성화 코드</label>
          <input id="esim-activation" className="field" autoCapitalize="none" autoComplete="off" spellCheck={false} value={activation} onChange={(e) => setActivation(e.target.value)} />
        </div>
      </details>

      <label className="form-label" htmlFor="esim-days">사용 기간</label>
      <div className="row">
        <input id="esim-days" className="field esim-days" type="number" inputMode="numeric" min={1} max={90} value={days} onChange={(e) => setDays(e.target.value)} />
        <span className="small muted">일{validDays && ` = 켠 뒤 ${esimHours({ days: dayCount })}시간`}</span>
      </div>

      {error && <p className="small esim-error" role="alert">{error}</p>}
      {text.trim() && !code && !error && <p className="small esim-error">활성화 코드를 찾지 못했어요. 링크 전체를 붙여넣거나 QR 캡처를 올려 주세요.</p>}
      {code && <p className="small esim-ok"><Check size={14} aria-hidden="true" /> 활성화 코드를 확인했어요</p>}
      <button type="submit" className="btn primary big" disabled={busy || !code || !validDays}>{busy ? '저장 중…' : '저장'}</button>
      {onCancel && <button type="button" className="btn big" disabled={busy} onClick={onCancel}>취소</button>}
    </form>
  );
}
