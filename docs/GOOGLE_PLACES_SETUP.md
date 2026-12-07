# Google Places 장소 검색 설정 가이드

사진 등록과 수정 화면은 Google Places의 텍스트 검색과 현재 위치 주변 검색을 사용합니다. 검색 결과를 선택하면 Google 장소 ID만 저장하며, 장소 이름과 위치는 표시할 때 Google에서 다시 불러옵니다. 직접 입력한 이름과 기기 GPS 좌표는 별도로 저장합니다. 검색을 사용할 수 없어도 직접 입력과 GPS는 사용할 수 있습니다.

## 1. Google Cloud 준비

1. [Google Cloud 콘솔](https://console.cloud.google.com/)에서 기존 지도에 사용하는 프로젝트를 선택합니다.
2. 프로젝트에 결제 계정이 연결되어 있는지 확인합니다. 무료 제공량 내에서 사용하더라도 결제 계정이 필요합니다.
3. **API 및 서비스 → 라이브러리**에서 **Maps JavaScript API**와 **Places API (New)**를 각각 사용 설정합니다.
4. **API 및 서비스 → 사용자 인증 정보**에서 웹용 API 키를 열고 API 제한에 두 API를 허용합니다. [지도 설정 가이드](GOOGLE_MAPS_SETUP.md)의 웹사이트 리퍼러 제한에 `https://gwanguian.github.io/*`와 개발 주소가 포함됐는지 확인합니다. 브라우저는 요청 시 경로를 제외한 출처만 보낼 수 있으므로 `https://gwanguian.github.io/fukuoka-trip/*`만 허용하면 검색이 거부될 수 있습니다. 호스트 전체 허용은 같은 호스트의 다른 경로까지 허용하므로 API 제한과 할당량도 적용합니다.

## 2. 키와 배포

기존 지도와 동일한 `VITE_GOOGLE_MAPS_API_KEY`를 사용합니다. 로컬에서는 `.env.local`에 값을 넣고 개발 서버를 다시 시작합니다. 배포 환경에서는 기존 GitHub Actions의 동일한 시크릿을 설정한 뒤 프런트엔드를 다시 빌드합니다. 브라우저에 포함되는 키이므로 비밀키로 취급할 수 없고 웹사이트와 API 제한이 필요합니다.

## 3. 비용과 할당량

[공식 가격표](https://developers.google.com/maps/billing-and-pricing/pricing)에서 Text Search, Nearby Search, Place Details의 요청 필드별 SKU와 무료 제공량을 확인합니다. 같은 프로젝트의 다른 사용량도 합산될 수 있습니다. Cloud 콘솔의 **할당량**에서 사용 가능한 요청 제한을 보수적으로 설정하고, **결제 → 예산 및 알림**을 설정하세요. 예산 알림만으로 요청이나 요금이 자동 차단되지는 않습니다. 제한이 공유 프로젝트의 다른 기능에도 영향을 줄 수 있으므로 변경 전 확인하세요.

## 4. 확인

1. 사진을 선택하고 장소 검색에 가게 이름을 넣어 결과를 선택합니다.
2. 현재 위치 권한을 허용하고 주변 장소를 검색합니다. GPS 좌표는 사진을 올리는 시점의 위치입니다.
3. 사진을 등록한 뒤 상세 화면과 지도에서 장소가 표시되는지 확인합니다.
4. 위치 권한 거부나 검색 실패 시 장소 이름을 직접 입력해 저장할 수 있는지 확인합니다.
5. 브라우저 및 Google Cloud의 API 오류와 요청 사용량을 확인합니다.

## 문제 해결

- `PERMISSION_DENIED` / `ACCESS_DENIED`가 나타나면 키의 웹사이트 제한에 `https://gwanguian.github.io/*`가 있는지, Maps JavaScript API와 Places API (New)가 활성화되어 있고 키의 API 제한에도 허용되어 있는지 확인합니다. 브라우저 요청은 전체 경로 대신 출처만 전달할 수 있습니다.
- 결제 오류가 나타나면 선택한 Google Cloud 프로젝트의 결제 계정 상태를 확인합니다.
- 검색 결과가 없으면 검색어를 바꾸거나 직접 입력합니다. 할당량 도달 시 제한과 사용량을 확인합니다.
- GPS가 실패하면 HTTPS 사용 여부, 기기의 위치 설정 및 브라우저 권한을 확인합니다.
- 장소 표시에는 네트워크와 Places 조회가 필요합니다. 삭제되었거나 접근할 수 없는 장소는 다시 불러오지 못할 수 있습니다.

## 데이터와 출처

Google 장소 ID 외의 Google Places 결과를 자체 DB에 영구 저장하지 않습니다. 검색 결과와 장소 이름을 지도 밖에 표시할 때는 Google 출처 표시가 필요합니다. 지도에서 결과를 보여줄 때와 개인정보 처리방침·이용약관을 준비할 때도 [Places 정책](https://developers.google.com/maps/documentation/places/web-service/policies)과 적용되는 Google 약관을 확인하세요. 무료 제공량, 필드별 요금 및 정책은 변경될 수 있으므로 배포 전에 다시 확인합니다.

사진 데이터베이스에는 `worker/migrations/0007_photo_details.sql` 마이그레이션이 필요합니다. 기존 데이터를 백업하고 프로젝트의 마이그레이션 절차에 따라 적용한 후 변경된 Worker와 프런트엔드를 배포하세요.
