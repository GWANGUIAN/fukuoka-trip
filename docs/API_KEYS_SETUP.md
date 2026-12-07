# 실시간 정보 API 키 설정 가이드

앱의 **날씨 탭 특보·지진**, **공식 환율 자동 갱신**, **인천공항 실시간(탑승구·지연·출국장 혼잡도)** 기능에 쓰는 외부 API 정리입니다.
키는 모두 **Cloudflare Worker(`worker/`)의 비밀값**으로만 저장합니다. 브라우저에는 노출되지 않고, 레포(공개)에도 커밋하지 않습니다.
키가 없어도 앱은 동작합니다. 해당 기능만 숨겨지거나 기본값(환율 9.3원/엔)으로 보입니다.

| 기능 | 제공처 | 키 | Worker 비밀값 이름 |
|---|---|---|---|
| 일본 기상특보·지진 | 일본 기상청(JMA) 방재 JSON | **필요 없음** | – |
| 인천공항 운항 현황(탑승구·체크인 카운터·지연/결항) | 공공데이터포털 | 필요 | `DATA_GO_KR_KEY` |
| 인천공항 출국장 시간대별 예상 인원 | 공공데이터포털 | (위와 같은 키) | `DATA_GO_KR_KEY` |
| 관세청 과세환율(입국 관세 계산기) | 공공데이터포털 | (위와 같은 키) | `DATA_GO_KR_KEY` |
| 매일 환율(엔화 계산기·위스키·지갑) | 한국수출입은행 | 필요 | `EXIM_KEY` |

> 공공데이터포털은 **계정당 인증키가 하나**입니다. API마다 "활용신청"만 따로 하면 같은 키로 모두 호출할 수 있어요.

---

## 1. 공공데이터포털 (data.go.kr) 키

### 1-1. 회원가입
1. https://www.data.go.kr 접속 → 오른쪽 위 **회원가입** (간편 인증 또는 이메일)
2. 로그인

### 1-2. API 3개 활용신청
아래 페이지마다 **활용신청** 버튼 → 양식 작성 → 신청.

| API | 페이지 |
|---|---|
| 인천국제공항공사_여객편 운항현황(다국어) | https://www.data.go.kr/data/15095093/openapi.do |
| 인천국제공항공사_승객예고-출·입국장별 | https://www.data.go.kr/data/15095066/openapi.do |
| 관세청_관세환율정보(GW) | 포털 검색창에 `관세환율정보` 검색 → **관세청_관세환율정보(GW)** (오픈 API, End Point `https://apis.data.go.kr/1220000/retrieveTrifFxrtInfo`) |

양식 작성 팁
- **활용 목적**: `웹 사이트 개발` (또는 기타)
- **상세 기능 정보**: 필요한 기능(오퍼레이션) 전부 체크
- **활용 목적 설명**: `3인 개인 여행 일정 웹앱에서 항공편 상태·출국장 혼잡도·환율 표시(비상업)` 정도면 충분합니다.
- **라이선스 표시** 동의 체크

신청하면 대부분 **자동 승인**(개발계정, 하루 1,000건)됩니다. 이 앱은 하루 수십 건만 씁니다.

### 1-3. 인증키 복사
1. **마이페이지 → 데이터활용 → Open API → 활용신청 현황** 에서 승인 상태 확인
2. 아무 API나 눌러 상세로 들어가면 **일반 인증키** 가 두 개(Encoding / Decoding) 보입니다.
3. **Decoding 키**를 복사하세요. (Worker가 주소에 넣을 때 자동으로 인코딩합니다. Encoding 키를 넣으면 두 번 인코딩돼서 `SERVICE_KEY_IS_NOT_REGISTERED_ERROR`가 납니다.)

> ⏱ 승인 직후 1~2시간은 키가 아직 등록되지 않았다는 오류(`SERVICE_KEY_IS_NOT_REGISTERED_ERROR`, 코드 30)가 날 수 있습니다. 잠시 뒤 다시 시도하세요.

### 1-4. 동작 확인 (브라우저 주소창)
`<키>` 자리에 **Encoding 키**를 넣으면 브라우저에서 바로 확인할 수 있습니다.
```
https://apis.data.go.kr/B551177/StatusOfPassengerFlightsOdp/getPassengerDeparturesOdp?serviceKey=<키>&type=json&lang=K
```
항공편 목록 JSON이 나오면 성공입니다.

---

## 2. 한국수출입은행 환율 키

1. https://www.koreaexim.go.kr/ir/HPHKIR020M01?apino=2&viewtype=C 접속 (환율 Open API 소개 페이지)
2. **인증키 발급 신청** → 이메일·이용 목적 입력 → 이메일 인증
3. 발급된 인증키(영문·숫자 32자 정도) 복사 — 보통 즉시 발급, 하루 1,000건

동작 확인:
```
https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON?authkey=<키>&data=AP01
```
- 영업일 **오전 11시 전후**에 그날 환율이 올라옵니다. 그 전이나 주말·공휴일엔 `[]`(빈 배열)이 정상입니다. 그날 값이 없으면 앱은 직전 값을 그대로 씁니다.
- 예전 주소 `www.koreaexim.go.kr/site/program/...` 는 2026-04-30에 종료됐으니 `oapi.` 주소만 씁니다.

---

## 3. 일본 기상청(JMA) — 키 없음

설정할 것이 없습니다. 참고로 쓰는 주소:
- 기상특보(후쿠오카현): `https://www.jma.go.jp/bosai/warning/data/r8/400000.json` — 후쿠오카시 지역 코드 `4013000`
- 지진 목록: `https://www.jma.go.jp/bosai/quake/data/list.json` — 후쿠오카현 진도 코드 `40`

> 공식 API가 아니라 기상청 홈페이지가 쓰는 파일입니다. 2026-05-29 새 방재기상정보 체계로 바뀌면서 예전 주소(`bosai/warning/data/warning/…`)는 5/28 데이터에서 멈췄습니다. 주소가 또 바뀌면 앱은 "특보 확인 불가"로 표시합니다.

---

## 4. Worker에 키 등록

```powershell
cd worker
npx wrangler secret put DATA_GO_KR_KEY   # 공공데이터포털 Decoding 키 붙여넣기
npx wrangler secret put EXIM_KEY         # 수출입은행 키 붙여넣기
```
등록 즉시 배포된 Worker에 반영됩니다(재배포 불필요).

로컬(`npm run dev` / launch.json `api`)에서 테스트하려면 gitignore된 `worker/.dev.vars`에 추가:
```
DATA_GO_KR_KEY=...
EXIM_KEY=...
```

등록 확인:
```powershell
npx wrangler secret list
```

## 5. 등록 후 확인

- `https://fukuoka-trip-api.bbaa3218.workers.dev/rates` → `auto`(수출입은행)·`customs`(관세청) 값이 보이면 환율 OK.
  값은 cron이 채우므로 등록 후 최대 5분(수출입은행은 그날 11:30 이후) 기다리세요.
- `https://fukuoka-trip-api.bbaa3218.workers.dev/live/weather-alerts` → 특보·지진 JSON (키 불필요)
- 인천공항 운항 정보는 **당일 편만** 조회됩니다. LJ421은 2027-01-22 새벽부터 보입니다.

## 6. 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| `SERVICE_KEY_IS_NOT_REGISTERED_ERROR` | 승인 직후(1~2시간 대기) 또는 Encoding 키를 넣음 → Decoding 키로 다시 `secret put` |
| `LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR` | 하루 호출 한도 초과 → 다음 날 자동 복구 |
| 관세청 `403` / `SERVICE_KEY_IS_NOT_REGISTERED_ERROR` (인천공항은 되는데) | 관세청_관세환율정보 **활용신청을 안 했거나 승인 전** → 1-2 표의 세 번째 API 신청. 그동안 관세 계산기는 참고값을 씀 |
| 수출입은행 `result: 3` | 인증키 오류 → 키 다시 확인 |
| 수출입은행 `[]` | 11시 이전·휴일 → 정상, 직전 값 사용 |
| 환율이 계속 9.3 | `EXIM_KEY` 미등록 또는 Worker 로그(`npx wrangler tail`)에서 오류 확인 |

## 7. 현재 등록 상태 (2026-12-07)

- `DATA_GO_KR_KEY`, `EXIM_KEY`: 배포 Worker 시크릿 + `worker/.dev.vars` 등록 완료
- 인천공항 운항현황·승객예고: 동작 확인
- 수출입은행: 동작 확인 (12/7 JPY(100) 819.7원)
- 관세청 관세환율: 동작 확인 (12/6~ 주 USD 1,329.32원 · JPY 8.2917원/엔)
