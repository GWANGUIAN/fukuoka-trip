// 일본에서 사올 위스키 — 디시 위스키 마이너 갤러리 「일본」 검색 질문글(사올·추천·구매) 50개의 댓글에서 모은 추천 목록.
// mentions = 그 위스키가 언급된 글 수. 가격은 댓글에 나온 일본 가격 우선, 나머지는 일본 리쿼샵·면세 대략가(≈).
// 사진: public/whisky/<id>.webp (scripts/fetch-whisky-images.mjs)

export type WhiskyCategory = 'japanese' | 'single-malt' | 'peat' | 'blend' | 'bourbon' | 'world';

export interface Whisky {
  id: string;
  name: string;
  nameEn: string;
  nameJa?: string;
  category: WhiskyCategory;
  brand?: string;
  abv?: number;
  volumeMl?: number;
  /** 일본 대략가 (엔) */
  priceYen: number;
  priceNote?: string;
  where?: string;
  /** 댓글 요지 한 줄 요약 */
  why: string;
  mentions: number;
  tags?: string[];
  /** 갤 추천이 아니라 직접 추가한 항목 */
  added?: boolean;
}

export const WHISKY_CATEGORY_LABEL: Record<WhiskyCategory, string> = {
  japanese: '재패니즈',
  'single-malt': '싱글몰트',
  peat: '피트',
  blend: '블렌디드',
  bourbon: '버번',
  world: '대만·아이리시',
};

export const WHISKY_SOURCE = {
  label: '디시 위스키 마이너 갤러리 「일본」 질문글 50개 댓글',
  period: '2026-10 ~ 12',
};

export const whiskies: Whisky[] = [
  // ── 재패니즈 ──
  { id: 'hibiki-bc', name: '히비키 블렌더스 초이스', nameEn: "Hibiki Blender's Choice", nameJa: '響 ブレンダーズチョイス', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 17600, priceNote: '리쿼샵 ≈¥17,600 · 면세 ≈¥16,000 · 돈키호테는 2–3천엔 비쌈', where: '리쿼샵 · 공항 면세', why: '20만원 안쪽 히비키로는 이게 정답이라는 반응. 한국에선 30만원이 넘어 일본에서 사는 게 확실히 이득', mentions: 11, tags: ['선물', '입문', '가성비'] },
  { id: 'hakushu-bittersweet', name: '하쿠슈 비터스윗', nameEn: 'Hakushu Bittersweet', nameJa: '白州 ビタースウィート', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 17000, priceNote: '공항 면세 ≈16만원', where: '공항 면세 (한정)', why: '슬롯 하나 남으면 "비터"라는 답이 가장 많음. 공항마다 재고 편차가 있어서 인터넷 면세로 미리 사두는 게 안전', mentions: 11, tags: ['면세 한정', '선물'] },
  { id: 'hakushu-12', name: '하쿠슈 12년', nameEn: 'Hakushu 12 Year', nameJa: '白州 12年', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 20000, where: '리쿼샵', why: 'NAS보다 확실히 낫다는 의견. 버번캐 좋아하면 야마12와 함께 추천', mentions: 3, tags: ['청량', '선물'] },
  { id: 'hakushu-nas', name: '하쿠슈 NAS (DR)', nameEn: 'Hakushu Distiller’s Reserve', nameJa: '白州 NV', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 7700, priceNote: '정가 ≈¥7,000–7,700 · 편의점 180/200ml도 있음', where: '리쿼샵 · 편의점', why: '예산이 딱 이 정도라면 정가 구매는 괜찮은 픽. 남는 용량은 편의점 소병으로 채우기', mentions: 5, tags: ['하이볼', '가성비'] },
  { id: 'hakushu-18', name: '하쿠슈 18년', nameEn: 'Hakushu 18 Year', nameJa: '白州 18年', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 55000, priceNote: '정가 기준 · 구하기 어려움', where: '추첨 · 리쿼샵', why: '면세 한도를 꽉 채운다면 야마·하쿠 18년 정가 구매를 추천', mentions: 1, tags: ['고숙성', '선물'] },
  { id: 'hakushu-story', name: '하쿠슈 스토리 오브 더 디스틸러리', nameEn: 'Hakushu Story of the Distillery', nameJa: '白州 Story of the Distillery', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 22000, where: '리쿼샵', why: '하쿠슈 증류소 연도별 한정판을 노려보라는 추천', mentions: 1, tags: ['한정'] },
  { id: 'yamazaki-12', name: '야마자키 12년', nameEn: 'Yamazaki 12 Year', nameJa: '山崎 12年', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 21000, priceNote: '≈¥20,000–23,000 · 후쿠오카 시내 2.3–2.4만엔 목격', where: '리쿼샵', why: '"생각보다 맛있다"는 후기가 많음. ¥20,000 이하에 보이면 사라는 기준이 나옴', mentions: 4, tags: ['선물', '버번캐'] },
  { id: 'yamazaki-nas', name: '야마자키 NAS (DR)', nameEn: 'Yamazaki Distiller’s Reserve', nameJa: '山崎 NV', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 7700, priceNote: '정가 ≈¥7,000', where: '리쿼샵 · 증류소', why: '하쿠슈 DR과 묶어 사는 사람이 많음. 다만 12년과는 급이 다르다는 지적도', mentions: 3, tags: ['하이볼', '가성비'] },
  { id: 'yamazaki-18', name: '야마자키 18년', nameEn: 'Yamazaki 18 Year', nameJa: '山崎 18年', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 55000, priceNote: '정가 기준 · 구하기 어려움', where: '추첨 · 리쿼샵', why: '면세 한도 꽉 채울 한 병으로 정가에 보이면 추천', mentions: 1, tags: ['고숙성', '선물'] },
  { id: 'yamazaki-smoky', name: '야마자키 스모키 배치', nameEn: 'Yamazaki Smoky Batch The First', nameJa: '山崎 スモーキーバッチ', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 17000, priceNote: '공항 면세 ≈16만원', where: '공항 면세 (한정)', why: '비터스윗과 함께 공항 한정 "일위 삼종세트"로 자주 묶임', mentions: 3, tags: ['면세 한정', '스모키'] },
  { id: 'hibiki-harmony', name: '히비키 재패니즈 하모니', nameEn: 'Hibiki Japanese Harmony', nameJa: '響 JAPANESE HARMONY', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 11000, where: '리쿼샵 · 마트', why: '입문용으로는 괜찮지만 굳이 해외에서 살 필요는 없고, 블렌더스 초이스가 낫다는 의견', mentions: 2, tags: ['입문'] },
  { id: 'yoichi-10', name: '요이치 10년', nameEn: 'Yoichi 10 Year', nameJa: '余市 10年', category: 'japanese', brand: '닛카', abv: 45, volumeMl: 700, priceYen: 11000, where: '리쿼샵', why: '"대존맛"이라는 평. 구형이 보이면 노려볼 만함', mentions: 5, tags: ['피트', '선물'] },
  { id: 'miyagikyo-10', name: '미야기쿄 10년', nameEn: 'Miyagikyo 10 Year', nameJa: '宮城峡 10年', category: 'japanese', brand: '닛카', abv: 45, volumeMl: 700, priceYen: 11000, where: '리쿼샵', why: '요이치 10과 함께 슬롯 채우기 좋은 닛카 10년', mentions: 2, tags: ['과일', '셰리'] },
  { id: 'taketsuru-pure', name: '타케츠루 퓨어 몰트', nameEn: 'Taketsuru Pure Malt', nameJa: '竹鶴 ピュアモルト', category: 'japanese', brand: '닛카', abv: 43, volumeMl: 700, priceYen: 7700, priceNote: '정가 ¥7,700 · 요즘 물량이 많이 풀림', where: '리쿼샵', why: '예산 10만원 안쪽 추천. 요즘은 정가보다 싸게 보이기도 함', mentions: 1, tags: ['가성비'] },
  { id: 'taketsuru-grande', name: '타케츠루 그란데', nameEn: 'Taketsuru Pure Malt Grande', nameJa: '竹鶴 グランデ', category: 'japanese', brand: '닛카', abv: 43, volumeMl: 1000, priceYen: 11000, priceNote: '한국 출국 면세 할인가 ≈11만원', where: '출국 면세 (인터넷 면세)', why: '9만원 이하에 줍거나 할인받아 11만원이면 이득. 요이치 그란데도 같이 추천', mentions: 2, tags: ['면세 한정', '1L'] },
  { id: 'nikka-ftb', name: '닛카 프롬 더 배럴', nameEn: 'Nikka From the Barrel', nameJa: 'フロム・ザ・バレル', category: 'japanese', brand: '닛카', abv: 51.4, volumeMl: 500, priceYen: 3800, where: '리쿼샵 · 마트', why: '가성비 데일리 추천의 단골. 500ml라 2L 남는 용량 채우기에도 좋음', mentions: 5, tags: ['가성비', '고도수', '500ml'] },
  { id: 'nikka-frontier', name: '닛카 프론티어', nameEn: 'Nikka Frontier', nameJa: 'ニッカ フロンティア', category: 'japanese', brand: '닛카', abv: 48, volumeMl: 500, priceYen: 2500, where: '마트 · 편의점', why: '가쿠빈 대신 하이볼용으로 이걸 사라는 추천. 국내보다 2만원쯤 쌈', mentions: 5, tags: ['하이볼', '가성비', '500ml'] },
  { id: 'nikka-coffey-malt', name: '닛카 코페이 몰트', nameEn: 'Nikka Coffey Malt', nameJa: 'カフェモルト', category: 'japanese', brand: '닛카', abv: 45, volumeMl: 700, priceYen: 7700, where: '리쿼샵', why: '5만원 안팎으로 편하게 마실 한 병으로 거론', mentions: 1, tags: ['달달'] },
  { id: 'suntory-old', name: '산토리 올드', nameEn: 'Suntory Old', nameJa: 'サントリーオールド', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 2600, where: '마트 · 편의점', why: '"가성비 개꿀"이라는 평. 온더락으로 집에서 금방 비운다는 후기', mentions: 2, tags: ['가성비', '데일리'] },
  { id: 'suntory-royal', name: '산토리 로얄', nameEn: 'Suntory Royal', nameJa: 'サントリーローヤル', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 5000, where: '마트', why: '하이볼 최강이라는 의견과 이 돈이면 야마자키 NAS가 낫다는 의견이 갈림', mentions: 2, tags: ['하이볼'] },
  { id: 'kakubin', name: '산토리 가쿠빈', nameEn: 'Suntory Kakubin', nameJa: '角瓶', category: 'japanese', brand: '산토리', abv: 40, volumeMl: 700, priceYen: 2000, priceNote: '200ml 소병도 있음', where: '편의점 · 마트', why: '하이볼 베이스. 다만 남는 용량을 채울 거라면 닛카 프론티어나 하쿠슈 소병을 더 추천', mentions: 3, tags: ['하이볼', '데일리'] },
  { id: 'suntory-ao', name: '산토리 AO', nameEn: 'Suntory World Whisky AO', nameJa: '碧 Ao', category: 'japanese', brand: '산토리', abv: 43, volumeMl: 700, priceYen: 5500, where: '리쿼샵 · 면세', why: '500ml 남은 슬롯을 채울 후보로 나옴', mentions: 1, tags: ['블렌디드'] },
  { id: 'ichiros-mwr', name: '이치로즈 몰트 MWR', nameEn: "Ichiro's Malt Mizunara Wood Reserve", nameJa: 'イチローズモルト MWR', category: 'japanese', brand: '벤처 위스키', abv: 46, volumeMl: 700, priceYen: 8000, priceNote: 'MWR·DD 면세 ≈¥8,000 · 화이트라벨은 ≈¥4,000', where: '리쿼샵 · 면세', why: '야마·하쿠 DR의 대체재로 추천. 5만원 선이면 화이트라벨도 거론', mentions: 2, tags: ['미즈나라'] },
  { id: 'tsunuki', name: '마르스 츠누키 싱글몰트', nameEn: 'Mars Tsunuki Single Malt', nameJa: 'シングルモルト津貫', category: 'japanese', brand: '혼보 주조', abv: 50, volumeMl: 700, priceYen: 8200, priceNote: '면세 ≈¥8,200', where: '리쿼샵 · 면세', why: '야마·하쿠 DR 대신 살 만한 크래프트 싱글몰트. 매년 나오는 에디션도 추천', mentions: 3, tags: ['크래프트', '고도수'] },
  { id: 'sakurao', name: '사쿠라오 싱글캐스크', nameEn: 'Sakurao Single Cask', nameJa: '桜尾 シングルカスク', category: 'japanese', brand: '사쿠라오', abv: 58, volumeMl: 700, priceYen: 15000, where: '라쿠텐 · 리쿼샵', why: '여유가 있으면 넣어볼 만한 크래프트 싱글캐스크. 라쿠텐에서도 판매', mentions: 2, tags: ['크래프트', '캐스크 스트렝스'] },
  { id: 'akkeshi', name: '앗케시 (24절기 시리즈)', nameEn: 'Akkeshi Single Malt', nameJa: '厚岸 二十四節気', category: 'japanese', brand: '켄텐 실업', abv: 55, volumeMl: 700, priceYen: 16000, where: '리쿼샵', why: '피트+셰리 취향이면 개인적으로 추천. 다만 가능하면 시음해 보고 사라는 조언', mentions: 1, tags: ['크래프트', '피트'] },
  { id: 'nagahama', name: '나가하마 싱글몰트', nameEn: 'Nagahama Single Malt', nameJa: '長濱 シングルモルト', category: 'japanese', brand: '나가하마', abv: 50, volumeMl: 500, priceYen: 9000, where: '리쿼샵', why: '500ml라 2L 남는 슬롯 채우기에 딱 맞음. 사쿠라 캐스크도 거론', mentions: 3, tags: ['크래프트', '500ml'] },
  { id: 'kanosuke', name: '카노스케 히오키 팟스틸', nameEn: 'Kanosuke Hioki Pot Still', nameJa: '嘉之助 HIOKI POT STILL', category: 'japanese', brand: '카노스케', abv: 51, volumeMl: 700, priceYen: 7000, where: '공항 면세 · 리쿼샵', why: '면세 한도를 채울 때 공항 면세에서 함께 담을 후보', mentions: 2, tags: ['크래프트'] },
  { id: 'togouchi', name: '토고우치 싱글캐스크', nameEn: 'Togouchi Single Cask', nameJa: '戸河内 シングルカスク', category: 'japanese', brand: '사쿠라오', abv: 58, volumeMl: 700, priceYen: 15000, where: '라쿠텐 · 리쿼샵', why: '싱글캐스크가 "존맛"이었다는 후기. 일반판은 비추천', mentions: 1, tags: ['캐스크 스트렝스'] },

  // ── 스카치 싱글몰트 ──
  { id: 'glendronach-18', name: '글렌드로낙 18년', nameEn: 'GlenDronach 18 Allardice', category: 'single-malt', brand: '글렌드로낙', abv: 46, volumeMl: 700, priceYen: 25000, where: '리쿼샵', why: '드로낙은 12·15년 말고 18년 이상을 일본에서 사라는 조언. 꾸덕한 셰리', mentions: 3, tags: ['셰리', '꾸덕'] },
  { id: 'glendronach-21', name: '글렌드로낙 21년', nameEn: 'GlenDronach 21 Parliament', category: 'single-malt', brand: '글렌드로낙', abv: 48, volumeMl: 700, priceYen: 38000, where: '리쿼샵 · 빅카메라', why: '카발란 피노와 묶으면 면세 한도에 꽉 차는 조합. 구하기는 쉽지 않음', mentions: 3, tags: ['셰리', '고숙성'] },
  { id: 'glenfarclas-21', name: '글렌파클라스 21년', nameEn: 'Glenfarclas 21 Year', category: 'single-malt', brand: '글렌파클라스', abv: 43, volumeMl: 700, priceYen: 20000, where: '리쿼샵', why: '"빨젖21". 무난한 셰리 고숙성 가성비 픽으로 여러 번 추천', mentions: 3, tags: ['셰리', '가성비'] },
  { id: 'glenfarclas-25', name: '글렌파클라스 25년', nameEn: 'Glenfarclas 25 Year', category: 'single-malt', brand: '글렌파클라스', abv: 43, volumeMl: 700, priceYen: 35000, where: '리쿼샵', why: '달달한 셰리 좋아하는 사람에게 면세 한도용으로 추천', mentions: 1, tags: ['셰리', '고숙성'] },
  { id: 'edradour-cs', name: '에드라두어 캐스크 스트렝스', nameEn: 'Edradour Caledonia / Cask Strength', category: 'single-malt', brand: '에드라두어', abv: 58, volumeMl: 700, priceYen: 13000, where: '무카와 · 리쿼샵', why: '20만원 안쪽 셰리밤으로 추천', mentions: 1, tags: ['셰리', '캐스크 스트렝스'] },
  { id: 'kilkerran-8', name: '킬커란 8년 CS', nameEn: 'Kilkerran 8 Cask Strength', category: 'single-malt', brand: '글렌가일', abv: 57, volumeMl: 700, priceYen: 11000, where: '리쿼샵', why: '"꾸덕한" 위스키 추천에 1순위로 나옴. 버번·셰리 둘 다 있음', mentions: 1, tags: ['꾸덕', '캐스크 스트렝스'] },
  { id: 'kilkerran-16', name: '킬커란 16년', nameEn: 'Kilkerran 16 Year', category: 'single-malt', brand: '글렌가일', abv: 46, volumeMl: 700, priceYen: 17000, where: '리쿼샵', why: '새 로트가 풀리기 시작해서 노려볼 만하다는 추천', mentions: 1, tags: ['캠벨타운'] },
  { id: 'tamdhu-gr', name: '탐두 그란 레세르바', nameEn: 'Tamdhu Gran Reserva', category: 'single-malt', brand: '탐두', abv: 46, volumeMl: 700, priceYen: 16000, priceNote: '한국 면세 ≈19만원', where: '면세 · 리쿼샵', why: '셰리밤을 찾는다면 탐두 그란 레세르바를 추천', mentions: 1, tags: ['셰리'] },
  { id: 'tamdhu-18', name: '탐두 18년', nameEn: 'Tamdhu 18 Year', category: 'single-malt', brand: '탐두', abv: 46.8, volumeMl: 700, priceYen: 25000, where: '리쿼샵', why: '셰리파가 일본에서 노린 후보 (≈¥25,000)', mentions: 1, tags: ['셰리'] },
  { id: 'glengoyne-21', name: '글렌고인 21년', nameEn: 'Glengoyne 21 Year', category: 'single-malt', brand: '글렌고인', abv: 43, volumeMl: 700, priceYen: 20000, priceNote: '신형 ¥20,000 이하에 보임', where: '리쿼샵', why: '셰리파 구매 목록에 올라온 가성비 고숙성', mentions: 1, tags: ['셰리', '고숙성'] },
  { id: 'highland-park-18', name: '하이랜드파크 18년', nameEn: 'Highland Park 18 Viking Pride', category: 'single-malt', brand: '하이랜드파크', abv: 43, volumeMl: 700, priceYen: 30000, where: '리쿼샵 · 면세', why: '면세 슬롯에 추가로 담을 후보', mentions: 2, tags: ['셰리', '약피트'] },
  { id: 'glenfiddich-22', name: '글렌피딕 22년 그랑 코룬', nameEn: 'Glenfiddich 22 Gran Cortes', category: 'single-malt', brand: '글렌피딕', abv: 44, volumeMl: 700, priceYen: 38000, priceNote: '한국 면세 기준', where: '출국 면세', why: '면세에서 먼저 담는 사람이 많은데 금방 매진됨', mentions: 2, tags: ['면세', '고숙성'] },
  { id: 'clynelish-14', name: '클라이넬리쉬 14년', nameEn: 'Clynelish 14 Year', category: 'single-malt', brand: '클라이넬리쉬', abv: 46, volumeMl: 700, priceYen: 8000, where: '리쿼샵', why: '"확고한 최애"라는 후기. 왁시한 하이랜드', mentions: 1, tags: ['왁시'] },
  { id: 'glenlivet-19', name: '글렌리벳 19년', nameEn: 'Glenlivet 19 Year', category: 'single-malt', brand: '글렌리벳', abv: 40, volumeMl: 700, priceYen: 16000, priceNote: '출국 면세', where: '출국 면세', why: '만엔 안팎이면 출국 면세에서 리벳 19·타케츠루 그란데 같은 걸 사는 게 편하다는 조언', mentions: 1, tags: ['면세'] },

  // ── 피트 ──
  { id: 'laphroaig-25cs', name: '라프로익 25년 CS', nameEn: 'Laphroaig 25 Cask Strength', category: 'peat', brand: '라프로익', abv: 51, volumeMl: 700, priceYen: 50000, priceNote: '구하기 어려움', where: '면세 · 리쿼샵', why: '보이면 두 병 사라는 반응. 일본 리쿼샵이나 현대면세점 재고를 노려볼 것', mentions: 2, tags: ['피트', '고숙성'] },
  { id: 'octomore', name: '옥토모어 16.2 / 16.1', nameEn: 'Octomore 16.2', category: 'peat', brand: '브룩라디', abv: 59, volumeMl: 700, priceYen: 22000, priceNote: '한국 면세 16.1 ≈15만원', where: '면세 · 리쿼샵', why: '"옥돔". 고소하고 달달한 피트라 중독적이라는 평', mentions: 4, tags: ['피트', '캐스크 스트렝스'] },
  { id: 'bowmore-dc', name: '보모어 딥 앤 컴플렉스', nameEn: 'Bowmore Deep & Complex', category: 'peat', brand: '보모어', abv: 43, volumeMl: 1000, priceYen: 15270, priceNote: '무카와 ¥15,270', where: '무카와 · 면세', why: '셰리+약피트 취향에 추천. 다만 43도라 고도수파는 아쉬울 수 있음', mentions: 1, tags: ['셰리', '약피트'] },
  { id: 'bunnahabhain-12cs', name: '부나하벤 12년 CS', nameEn: 'Bunnahabhain 12 Cask Strength', category: 'peat', brand: '부나하벤', abv: 56, volumeMl: 700, priceYen: 12000, where: '리쿼샵', why: '빨젖21과 함께 가성비 픽으로 인정받음', mentions: 1, tags: ['셰리', '가성비', '캐스크 스트렝스'] },
  { id: 'talisker-10', name: '탈리스커 10년', nameEn: 'Talisker 10 Year', category: 'peat', brand: '탈리스커', abv: 45.8, volumeMl: 700, priceYen: 5500, where: '마트 · 리쿼샵', why: '조니 그린을 맛있게 마셨다면 가성비가 좋다는 추천', mentions: 1, tags: ['피트', '가성비'] },

  // ── 블렌디드 ──
  { id: 'chivas-mizunara', name: '시바스리갈 18 미즈나라', nameEn: 'Chivas Regal 18 Mizunara', nameJa: 'シーバスリーガル 18年 ミズナラ', category: 'blend', brand: '시바스리갈', abv: 40, volumeMl: 700, priceYen: 9000, priceNote: '≈¥9,000 · 일본 한정', where: '리쿼샵 (신주쿠 리커마운틴 재고 많음)', why: '"존맛탱" 일본 한정판. 선물이나 실속형 한 병으로 여러 번 추천', mentions: 5, tags: ['일본 한정', '선물', '가성비'] },
  { id: 'jw-blue', name: '조니워커 블루라벨', nameEn: 'Johnnie Walker Blue Label', category: 'blend', brand: '조니워커', abv: 40, volumeMl: 700, priceYen: 18000, priceNote: '면세 ≈13만원', where: '면세 · 리쿼샵', why: '선물용이 아니면 빼도 된다는 의견이 많음', mentions: 5, tags: ['선물'] },
  { id: 'jw-black', name: '조니워커 블랙 1L', nameEn: 'Johnnie Walker Black Label', category: 'blend', brand: '조니워커', abv: 40, volumeMl: 1000, priceYen: 3500, priceNote: '200ml 소병도 있음', where: '마트 · 면세', why: '애매하게 저렴한 술은 한국과 가격 차가 없으니 차라리 조니 블랙 1L', mentions: 4, tags: ['데일리', '1L'] },
  { id: 'jw-green', name: '조니워커 그린', nameEn: 'Johnnie Walker Green Label', category: 'blend', brand: '조니워커', abv: 43, volumeMl: 700, priceYen: 6000, where: '마트 · 리쿼샵', why: '저가 데일리 가성비로 블랙과 함께 거론', mentions: 2, tags: ['데일리', '가성비'] },
  { id: 'royal-salute-21', name: '로얄 살루트 21년', nameEn: 'Royal Salute 21 Year', category: 'blend', brand: '시바스 브라더스', abv: 40, volumeMl: 700, priceYen: 18000, where: '면세 · 리쿼샵', why: '출장길에 "입양"하는 사람이 많은 블렌디드 고숙성', mentions: 3, tags: ['선물', '고숙성'] },
  { id: 'dewars-dd', name: '듀어스 더블더블', nameEn: "Dewar's Double Double 21", category: 'blend', brand: '듀어스', abv: 46, volumeMl: 500, priceYen: 6000, where: '리쿼샵', why: '500ml라 남는 600ml 슬롯 채우기에 추천', mentions: 1, tags: ['500ml'] },
  { id: 'monkey-shoulder', name: '몽키 숄더', nameEn: 'Monkey Shoulder', category: 'blend', brand: '윌리엄 그랜트', abv: 40, volumeMl: 700, priceYen: 4000, where: '마트', why: '5만원 이하에서는 제일 무난하다는 평', mentions: 1, tags: ['데일리', '가성비'] },

  // ── 버번 ──
  { id: 'blanton-sftb', name: '블랑톤 SFTB', nameEn: "Blanton's Straight From The Barrel", category: 'bourbon', brand: '블랑톤', abv: 63, volumeMl: 700, priceYen: 22000, priceNote: '빅카메라 할인 시 ≈21만원 · 한국은 훨씬 비쌈', where: '빅카메라 · 리쿼샵', why: '"뱅기값 뽑는" 대표 버번. 다만 후쿠오카에서는 못 봤다는 후기도', mentions: 8, tags: ['고도수', '일본 이득'] },
  { id: 'blanton-gold', name: '블랑톤 골드', nameEn: "Blanton's Gold Edition", category: 'bourbon', brand: '블랑톤', abv: 51.5, volumeMl: 700, priceYen: 13000, where: '리쿼샵', why: '15만원 안팎 버번 추천. 일본이 한국 면세보다 저렴했다는 후기', mentions: 2, tags: ['일본 이득'] },
  { id: 'blanton-original', name: '블랑톤 오리지널', nameEn: "Blanton's Original Single Barrel", category: 'bourbon', brand: '블랑톤', abv: 46.5, volumeMl: 700, priceYen: 8000, where: '리쿼샵 · 마트', why: '한국 가격의 절반 수준이라 "국밥 블랑톤"', mentions: 3, tags: ['일본 이득', '가성비'] },
  { id: 'bookers', name: '부커스', nameEn: "Booker's Bourbon", category: 'bourbon', brand: '짐빔', abv: 63, volumeMl: 750, priceYen: 10760, priceNote: '≈¥10,760 · 한국 가격도 좋은 편', where: '리쿼샵', why: '고도수 직관적인 단맛. 다만 한국 가격이 좋아서 일본에선 아쉽다는 의견도', mentions: 6, tags: ['고도수'] },
  { id: 'wt-rare-breed', name: '와일드터키 레어 브리드', nameEn: 'Wild Turkey Rare Breed', category: 'bourbon', brand: '와일드터키', abv: 58.4, volumeMl: 700, priceYen: 6000, where: '마트 · 리쿼샵', why: '가성비 버번으로 꾸준히 거론. 일본에서 5만원대 가능', mentions: 4, tags: ['고도수', '가성비'] },
  { id: '1792-15', name: '1792 15년', nameEn: '1792 Aged 15 Years', category: 'bourbon', brand: '바톤 1792', abv: 50.5, volumeMl: 750, priceYen: 32000, where: '리쿼샵', why: '15만원 안쪽 버번을 찾을 때 나왔지만 가격이 30만원대로 오름', mentions: 1, tags: ['고숙성'] },
  { id: 'jd-heritage', name: '잭다니엘 헤리티지 배럴', nameEn: "Jack Daniel's Heritage Barrel", category: 'bourbon', brand: '잭다니엘', abv: 50, volumeMl: 700, priceYen: 7000, where: '리쿼샵', why: '50도에 가격 대비 양이 든든하다는 평', mentions: 1, tags: ['가성비'] },
  { id: 'makers-cellar', name: '메이커스마크 셀러 에이지드', nameEn: "Maker's Mark Cellar Aged", category: 'bourbon', brand: '메이커스마크', abv: 57, volumeMl: 700, priceYen: 16000, priceNote: '아마존 재팬 수령 시 가격 좋음', where: '아마존 재팬', why: '15만원 언더 버번으로 강추. 못 구하면 프라이빗 셀렉트라도', mentions: 1, tags: ['고도수', '한정'] },
  { id: 'makers-cs', name: '메이커스마크 CS', nameEn: "Maker's Mark Cask Strength", category: 'bourbon', brand: '메이커스마크', abv: 55, volumeMl: 700, priceYen: 7000, where: '면세 · 리쿼샵', why: '갈 때 면세점에서 사면 아주 싸다는 추천', mentions: 2, tags: ['고도수'] },
  { id: 'four-roses', name: '포로지스 플래티넘 / 싱글배럴', nameEn: 'Four Roses Platinum', nameJa: 'フォアローゼズ プラチナ', category: 'bourbon', brand: '포로지스', abv: 43, volumeMl: 750, priceYen: 6500, priceNote: '일본 한정판 있음', where: '리쿼샵 · 마트', why: '일본 한정 플래티넘 줍기 추천. 다만 맛이 좀 아쉽다는 의견도', mentions: 3, tags: ['일본 한정'] },
  { id: 'eagle-rare', name: '이글레어', nameEn: 'Eagle Rare', category: 'bourbon', brand: '버팔로 트레이스', abv: 45, volumeMl: 700, priceYen: 7000, where: '면세', why: '15만원 정도 버번으로 면세에서 사기 추천', mentions: 1, tags: ['면세'] },
  { id: 'russell-reserve', name: '러셀 리저브', nameEn: "Russell's Reserve", category: 'bourbon', brand: '와일드터키', abv: 45, volumeMl: 750, priceYen: 6500, where: '면세', why: '갈 때 면세점에서 사면 아주 싸다는 추천', mentions: 1, tags: ['면세'] },
  { id: 'buffalo-trace', name: '버팔로 트레이스', nameEn: 'Buffalo Trace', category: 'bourbon', brand: '버팔로 트레이스', abv: 45, volumeMl: 750, priceYen: 4500, where: '마트', why: '저가 데일리 버번 추천', mentions: 1, tags: ['데일리', '가성비'] },
  { id: 'evan-williams-12', name: '에반 윌리엄스 12년 (레드라벨)', nameEn: 'Evan Williams 12 Year Red Label', nameJa: 'エヴァン・ウィリアムス 12年', category: 'bourbon', brand: '헤븐힐', abv: 50.5, volumeMl: 750, priceYen: 5500, priceNote: '≈¥5,000–6,000 · 매장에서 확인', where: '리쿼샵 · 마트', why: '직접 추가한 버번. 빨간 각진 병의 일본 위주 유통판이라 일본에서 사기 좋음. 갤에서는 데일리용으로 에반 블랙도 거론', mentions: 0, tags: ['일본 한정', '가성비', '고도수'], added: true },

  // ── 대만·아이리시 ──
  { id: 'kavalan-pino', name: '카발란 솔리스트 피노', nameEn: 'Kavalan Solist Fino Sherry Cask', category: 'world', brand: '카발란', abv: 57, volumeMl: 700, priceYen: 25000, priceNote: '빅카메라 쿠폰 할인 시 ≈20–25만원', where: '빅카메라 · 리쿼샵', why: '"일본 국밥픽". 꾸덕한 셰리를 찾으면 1순위. 빅카메라에 대부분 있음', mentions: 11, tags: ['셰리', '꾸덕', '캐스크 스트렝스'] },
  { id: 'kavalan-vinho', name: '카발란 솔리스트 비노 바리크', nameEn: 'Kavalan Solist Vinho Barrique', category: 'world', brand: '카발란', abv: 57, volumeMl: 700, priceYen: 13000, priceNote: '한국 면세 1L ≈18만원', where: '면세 · 빅카메라', why: '20만원 아래 한 병 후보로 비터스윗·블렌더스 초이스와 비교됨', mentions: 4, tags: ['와인캐스크'] },
  { id: 'kavalan-bourbon', name: '카발란 솔리스트 버번', nameEn: 'Kavalan Solist Ex-Bourbon Cask', category: 'world', brand: '카발란', abv: 57, volumeMl: 700, priceYen: 12000, priceNote: '1L 가성비', where: '면세 · 빅카메라', why: '"국밥픽"으로 유명한 실속형 카발란', mentions: 3, tags: ['가성비', '캐스크 스트렝스'] },
  { id: 'kavalan-port', name: '카발란 솔리스트 포트', nameEn: 'Kavalan Solist Port Cask', category: 'world', brand: '카발란', abv: 57, volumeMl: 700, priceYen: 15000, where: '빅카메라', why: '마지막 슬롯 후보로 비터스윗과 비교됨', mentions: 1, tags: ['포트캐스크'] },
  { id: 'kavalan-px', name: '카발란 솔리스트 PX', nameEn: 'Kavalan Solist PX Sherry Cask', category: 'world', brand: '카발란', abv: 57, volumeMl: 700, priceYen: 30000, where: '빅카메라', why: '제일 달지만 가성비는 피노보다 아쉽다는 평', mentions: 1, tags: ['셰리', '달달'] },
  { id: 'redbreast-21', name: '레드브레스트 21년', nameEn: 'Redbreast 21 Year', category: 'world', brand: '레드브레스트', abv: 46, volumeMl: 700, priceYen: 28000, where: '빅카메라 · 리쿼샵', why: '야마자키 12가 2.4만엔이면 차라리 이걸 사겠다는 추천', mentions: 2, tags: ['아이리시', '고숙성'] },
];
