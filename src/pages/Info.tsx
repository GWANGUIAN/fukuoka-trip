import { Link } from 'react-router-dom';
import { ExternalLink, JapaneseYen, Lightbulb, Link2, Plane, Smartphone, SunMoon } from 'lucide-react';
import { trip } from '../data/trip';
import { items as conbiniItems } from '../data/conbini';
import { whiskies } from '../data/whiskies';
import { spots } from '../data/spots';
import { ThemeToggle } from '../components/ThemeToggle';
import { YenCalculator } from '../components/YenCalculator';
import { CustomsCalculator } from '../components/CustomsCalculator';
import { useWeatherWeek, weatherInfo } from '../lib/weather';
import { hasWarning, useWeatherAlerts } from '../lib/live';

function WeatherEntry() {
  const { data } = useWeatherWeek();
  const { data: alerts } = useWeatherAlerts();
  const warn = hasWarning(alerts);
  const now = data ? `지금 ${data.now.temp}° ${weatherInfo(data.now.code).label}` : '지금 날씨';
  const alert = !alerts ? '시간별 · 7일 예보' : alerts.warnings.length ? `${alerts.warnings[0].label}${alerts.warnings.length > 1 ? ` 외 ${alerts.warnings.length - 1}` : ''}` : '특보 없음';
  return (
    <Link to="/info/weather" className="menu-banner menu-banner--weather info-banner">
      <span>
        <span className="menu-banner-title">후쿠오카 날씨</span>
        <span className="menu-banner-sub">{now} · {warn ? `⚠ ${alert}` : alert}</span>
      </span>
    </Link>
  );
}

export function Info() {
  return (
    <div className="page">
      <div>
        <h1 className="page-title">여행 정보</h1>
        <p className="page-sub">알아두면 좋은 것들</p>
      </div>

      <WeatherEntry />

      <Link to="/info/conbini" className="menu-banner menu-banner--cvs info-banner">
        <span>
          <span className="menu-banner-title">편의점 추천 상품</span>
          <span className="menu-banner-sub">세븐·로손·패밀리마트 {conbiniItems.length}개 · 유튜브 영상</span>
        </span>
      </Link>

      <Link to="/info/whisky" className="menu-banner menu-banner--whisky info-banner">
        <span>
          <span className="menu-banner-title">일본에서 사올 위스키</span>
          <span className="menu-banner-sub">위스키갤 추천 {whiskies.length}개 · 검색·가격대 필터</span>
        </span>
      </Link>

      <Link to="/info/spots" className="menu-banner menu-banner--spots info-banner">
        <span>
          <span className="menu-banner-title">일정 밖 추천 여행지</span>
          <span className="menu-banner-sub">시내 · 근교 당일치기 {spots.length}곳 · 사진과 글 · 필터</span>
        </span>
      </Link>

      <section>
        <h2 className="section-title"><JapaneseYen size={16} /> 엔화 계산기 · 면세 체크</h2>
        <YenCalculator />
      </section>

      <section id="customs">
        <h2 className="section-title"><Plane size={16} /> 입국 관세 계산기</h2>
        <CustomsCalculator />
      </section>

      <section>
        <h2 className="section-title"><Lightbulb size={16} /> 팁</h2>
        <div className="card list">
          {trip.tips.map((t) => (
            <div key={t.title} className="list-row" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="small" style={{ fontWeight: 700 }}>{t.title}</div>
                <div className="small muted">{t.body}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title"><Link2 size={16} /> 유용한 링크</h2>
        <div className="card list">
          {trip.links.map((l) => (
            <a key={l.url} className="list-row" href={l.url} target="_blank" rel="noreferrer">
              <span className="small" style={{ flex: 1, fontWeight: 600 }}>{l.title}</span>
              <ExternalLink size={15} className="faint" />
            </a>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title"><Smartphone size={16} /> 앱으로 쓰기</h2>
        <div className="card small muted stack">
          <div>안드로이드: 크롬 메뉴 → <b>홈 화면에 추가</b>(추천 · 예약 오픈 알림 지원). GitHub Releases의 APK 앱은 알림이 없어요.</div>
          <div>아이폰: 사파리 공유 버튼 → <b>홈 화면에 추가</b> → 추가된 앱에서 체크 탭 알림 켜기.</div>
          <div>한 번 열어두면 오프라인에서도 일정을 볼 수 있어요.</div>
        </div>
      </section>

      <section>
        <h2 className="section-title"><SunMoon size={16} /> 화면 테마</h2>
        <ThemeToggle />
      </section>

      <div className="footer-note">
        {trip.members.join(' · ')}
        <br />
        마지막 업데이트 {trip.updatedAt}
      </div>
    </div>
  );
}
