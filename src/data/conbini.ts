// 일본 편의점 추천 상품. 사진은 public/conbini/<id>.webp, 체인 로고는 public/conbini/logo-<chain>.svg
// 수집: 유튜브(어쩌다·매주 떠나는 호캉스·세오의 일본살이·후쿠오카에서 온 카나 등) 상품 타임라인 + 여행 블로그·가이드 교차 확인.
// mentions = 이 상품을 추천한 출처 수(영상·글). priceYen = 세금 포함 대략값(매장·시기별로 다름).

export type Chain = 'seven' | 'lawson' | 'familymart' | 'any';
export type ConbiniCategory = 'onigiri' | 'sandwich' | 'hot' | 'meal' | 'sweets' | 'drink' | 'alcohol' | 'snack';

export const CHAIN_LABEL: Record<Chain, string> = {
  seven: '세븐일레븐',
  lawson: '로손',
  familymart: '패밀리마트',
  any: '공통',
};

export const CATEGORY_LABEL: Record<ConbiniCategory, string> = {
  onigiri: '주먹밥',
  sandwich: '샌드위치·빵',
  hot: '핫스낵·오뎅',
  meal: '식사·면',
  sweets: '디저트',
  drink: '음료',
  alcohol: '주류',
  snack: '과자',
};

export interface ConbiniVideo {
  id: string; // YouTube video id
  title: string;
  channel: string;
  note?: string;
  chapters?: { t: number; label: string }[]; // t = 초
}

export interface ConbiniItem {
  id: string;
  chain: Chain;
  category: ConbiniCategory;
  name: string;
  nameJa: string;
  priceYen: number;
  review: string; // 한줄평
  mentions: number;
  tags?: string[];
  video?: { id: string; t: number }; // videos[].id + 시작 초
}

export const videos: ConbiniVideo[] = [
  {
    id: 'tygz8SGQ9xU',
    title: '일본 편의점 추천 간식 쇼핑리스트 | 후쿠오카 세븐일레븐 오뎅',
    channel: '어쩌다 eojjeoda',
    note: '후쿠오카 3박 4일 · 상품별 타임라인',
    chapters: [
      { t: 12, label: '미각당 오사츠도키' },
      { t: 28, label: '고구마 맛탕' },
      { t: 69, label: '오하요 쟈지 푸딩' },
      { t: 99, label: '세븐 오뎅' },
      { t: 140, label: '명란마요 스파게티' },
      { t: 170, label: '멜티키스' },
      { t: 218, label: '자가리코' },
      { t: 352, label: '로손 롤케이크' },
      { t: 362, label: '로손 모찌뿌요' },
    ],
  },
  {
    id: 'ElxrHLsaSZ8',
    title: '2026 일본 편의점 추천템 25종',
    channel: '매주 떠나는 호캉스',
    note: '세븐·패밀리마트·로손 · 상품별 타임라인',
    chapters: [
      { t: 25, label: '세븐일레븐 TOP7' },
      { t: 35, label: '타마고산도' },
      { t: 81, label: '오하요 크림브륄레' },
      { t: 110, label: '오하요 쟈지 푸딩' },
      { t: 174, label: '주먹밥' },
      { t: 189, label: '패밀리마트 도시락' },
      { t: 285, label: '아이스노미' },
      { t: 297, label: '수플레 푸딩' },
      { t: 331, label: '메론빵' },
      { t: 350, label: '로손 디저트' },
      { t: 399, label: '돈베이 키츠네' },
      { t: 439, label: '가라아게쿤' },
    ],
  },
  {
    id: 'vUm94YpCLTw',
    title: "일본인이 직접 알려주는 '로손·세븐·패밀리' 인생 음식 리스트",
    channel: '후쿠오카에서 온 카나Kana',
    note: '후쿠오카 출신 일본인의 체인별 추천',
    chapters: [
      { t: 34, label: '세븐일레븐' },
      { t: 279, label: '패밀리마트' },
      { t: 408, label: '로손' },
    ],
  },
  {
    id: 'psMOvd99J60',
    title: '일본 편의점 3사 비교 총정리 | 쇼핑리스트 한 번에',
    channel: '세오의 일본살이',
    note: '체인별 쇼핑리스트 약 28분',
    chapters: [
      { t: 25, label: '패밀리마트' },
      { t: 579, label: '로손' },
      { t: 1037, label: '세븐일레븐' },
    ],
  },
  {
    id: 'ZXWOO837PHc',
    title: '일본 로손에서 사가면 진짜 이득일 거 같은 쇼핑리스트 10가지',
    channel: '세오의 일본살이',
    note: '로손 전용 8분',
  },
  {
    id: '8tJDPIFF5lg',
    title: '일본 편의점 이건 무조건 사드세요! 최애 간식 공개',
    channel: '지유롭게',
    note: '가격대·베스트/워스트 후기',
  },
];

export const items: ConbiniItem[] = [
  // ── 세븐일레븐 ──
  { id: 'seven-tamago-sando', chain: 'seven', category: 'sandwich', name: '타마고 샌드', nameJa: 'たまごサンド', priceYen: 300, review: '3사 중 가장 두툼하고 속이 꽉 찬 계란 샌드. 부드러운 빵까지 일본 편의점 입문 1순위.', mentions: 4, tags: ['대표템', '아침'], video: { id: 'ElxrHLsaSZ8', t: 35 } },
  { id: 'seven-oden', chain: 'seven', category: 'hot', name: '오뎅(어묵 꼬치)', nameJa: 'おでん', priceYen: 110, review: '1월이 제철. 계산대에서 원하는 재료만 골라 담는 따뜻한 국물, 추운 밤 숙소 가기 전에 딱.', mentions: 1, tags: ['겨울 제철', '개당 계산'], video: { id: 'tygz8SGQ9xU', t: 99 } },
  { id: 'seven-mentai-onigiri', chain: 'seven', category: 'onigiri', name: '명란마요 주먹밥', nameJa: 'おにぎり 辛子明太子マヨ', priceYen: 170, review: '살짝 매콤하고 고소해 한국 입맛에 잘 맞아요. 후쿠오카 왔으면 명란은 필수.', mentions: 3, tags: ['명란', '후쿠오카 감성'], video: { id: 'ElxrHLsaSZ8', t: 174 } },
  { id: 'seven-mentai-spaghetti', chain: 'seven', category: 'meal', name: '명란마요 스파게티', nameJa: '明太子マヨネーズ スパゲッティ', priceYen: 430, review: '전자레인지에 데워 먹는 명란 파스타. 한국에선 보기 힘든 맛이라 숙소 야식으로 추천.', mentions: 1, tags: ['명란', '야식'], video: { id: 'tygz8SGQ9xU', t: 140 } },
  { id: 'seven-ohayo-pudding', chain: 'seven', category: 'sweets', name: '오하요 저지 우유 푸딩', nameJa: 'おいしいジャージー牛乳プリン', priceYen: 170, review: '진한 우유 맛과 탱글한 식감. 가격 대비 만족도 높은 푸딩 대표 주자.', mentions: 3, tags: ['푸딩'], video: { id: 'tygz8SGQ9xU', t: 69 } },
  { id: 'seven-creme-brulee', chain: 'seven', category: 'sweets', name: '오하요 크림브륄레', nameJa: 'おいしい クリームブリュレ', priceYen: 190, review: '위에 캐러멜 층이 살아 있는 푸딩. 쫀득 달콤해서 디저트로 좋아요.', mentions: 1, tags: ['푸딩'], video: { id: 'ElxrHLsaSZ8', t: 81 } },
  { id: 'seven-daigaku-imo', chain: 'seven', category: 'snack', name: '고구마 맛탕', nameJa: '大学いも', priceYen: 220, review: '바삭달콤한 일본식 맛탕. 따뜻하게 데우면 겨울 간식으로 만족.', mentions: 1, tags: ['고구마'], video: { id: 'tygz8SGQ9xU', t: 28 } },

  // ── 패밀리마트 ──
  { id: 'fm-famichiki', chain: 'familymart', category: 'hot', name: '파미치키', nameJa: 'ファミチキ', priceYen: 240, review: '패밀리마트의 상징. 겉바속촉 닭다리살 튀김, 걸어 다니며 먹기 좋아요.', mentions: 2, tags: ['대표템', '핫스낵'] },
  { id: 'fm-kamadashi-pudding', chain: 'familymart', category: 'sweets', name: '카마다시 토로케루 푸딩', nameJa: '窯出しとろけるプリン', priceYen: 200, review: '입에서 녹는 부드러움. 패밀리마트 자체 브랜드라 다른 체인에선 못 사요.', mentions: 2, tags: ['푸딩', 'PB'] },
  { id: 'fm-souffle-pudding', chain: 'familymart', category: 'sweets', name: '수플레 푸딩', nameJa: 'スフレ・プリン', priceYen: 240, review: '폭신한 수플레와 푸딩을 한 번에. 푸딩 좋아하면 두 종류 다 비교해 보세요.', mentions: 2, tags: ['푸딩'], video: { id: 'ElxrHLsaSZ8', t: 297 } },
  { id: 'fm-melonpan', chain: 'familymart', category: 'sandwich', name: '메론빵', nameJa: 'メロンパン', priceYen: 140, review: '겉은 바삭 속은 폭신, 메론 맛은 없지만 모양이 메론. 기간 한정 맛도 자주 나와요.', mentions: 2, tags: ['빵'], video: { id: 'ElxrHLsaSZ8', t: 331 } },
  { id: 'fm-natto-maki', chain: 'familymart', category: 'onigiri', name: '낫또 마키', nameJa: '納豆巻き', priceYen: 150, review: '낫또 김밥. 호불호가 크니 도전하고 싶을 때만, 영상에서도 "애매템"으로 분류.', mentions: 2, tags: ['호불호', '도전'], video: { id: 'tygz8SGQ9xU', t: 386 } },
  { id: 'fm-ice-no-mi', chain: 'familymart', category: 'sweets', name: '글리코 아이스노미', nameJa: 'アイスの実', priceYen: 170, review: '한입 크기 얼음 알갱이 아이스. 포도·복숭아 등 과일 맛을 한 봉지에 가볍게.', mentions: 1, tags: ['아이스'], video: { id: 'ElxrHLsaSZ8', t: 285 } },

  // ── 로손 ──
  { id: 'lawson-karaage-kun', chain: 'lawson', category: 'hot', name: '가라아게쿤', nameJa: 'からあげクン', priceYen: 250, review: '한입 사이즈 닭튀김. 오리지널·레드(매운맛) 등 맛 종류가 다양해서 골라 먹는 재미.', mentions: 3, tags: ['대표템', '핫스낵'], video: { id: 'ElxrHLsaSZ8', t: 439 } },
  { id: 'lawson-uchi-roll', chain: 'lawson', category: 'sweets', name: '우치카페 프리미엄 롤케이크', nameJa: 'Uchi Café プレミアムロールケーキ', priceYen: 200, review: '촉촉한 시트에 생크림이 듬뿍. 로손 디저트 입문용으로 가장 무난.', mentions: 3, tags: ['우치카페', '디저트'], video: { id: 'tygz8SGQ9xU', t: 352 } },
  { id: 'lawson-mochi-puyo', chain: 'lawson', category: 'sweets', name: '모찌뿌요', nameJa: 'もちぷよ', priceYen: 220, review: '쫀득한 모찌 반죽에 크림. 보들보들한 식감 덕에 푸딩 다음 순위로 추천.', mentions: 1, tags: ['모찌'], video: { id: 'tygz8SGQ9xU', t: 362 } },
  { id: 'lawson-strawberry-mochi-roll', chain: 'lawson', category: 'sweets', name: '딸기 모찌롤', nameJa: 'もっちりロール いちご', priceYen: 230, review: '인위적이지 않고 자연스러운 딸기 맛. 겨울~봄 딸기 시즌에 특히 좋아요.', mentions: 1, tags: ['딸기', '겨울'] },

  // ── 공통(전 편의점) ──
  { id: 'any-jagarico', chain: 'any', category: 'snack', name: '자가리코', nameJa: 'じゃがりこ', priceYen: 180, review: '감자 스틱 과자. 바삭한 식감 때문에 맥주 안주·캐리어 속 선물로도 인기.', mentions: 1, tags: ['과자'], video: { id: 'tygz8SGQ9xU', t: 218 } },
  { id: 'any-meltykiss', chain: 'any', category: 'snack', name: '멜티키스', nameJa: 'meltykiss', priceYen: 250, review: '입에서 사르르 녹는 초콜릿. 겨울 한정 상품이라 1월 여행에 딱 맞는 간식.', mentions: 1, tags: ['겨울 한정', '초콜릿'], video: { id: 'tygz8SGQ9xU', t: 170 } },
  { id: 'any-osatsu-dokkii', chain: 'any', category: 'snack', name: '미각당 오사츠도키', nameJa: '味覚糖 おさつどきっ', priceYen: 160, review: '고구마 칩 스낵. 짭짤달콤해 가볍게 집어 먹기 좋아요.', mentions: 1, tags: ['고구마'], video: { id: 'tygz8SGQ9xU', t: 12 } },
  { id: 'any-garbo-strawberry', chain: 'any', category: 'snack', name: '가르보 딸기', nameJa: 'ガルボ いちご', priceYen: 230, review: '바삭한 초코볼 + 딸기 크림. 한입에 쏙 들어가는 달콤한 간식.', mentions: 1, tags: ['딸기', '초콜릿'] },
  { id: 'any-ghana-pistachio', chain: 'any', category: 'snack', name: '가나 피스타치오 초콜릿', nameJa: 'ガーナ ピスタチオ', priceYen: 230, review: '피스타치오 풍미가 진하게 퍼지는 가나 한정판. 초콜릿 좋아하면 추천.', mentions: 1, tags: ['초콜릿'] },
  { id: 'any-karamucho', chain: 'any', category: 'snack', name: '카라무쵸 핫칠리', nameJa: 'カラムーチョ ホットチリ', priceYen: 170, review: '얼얼하게 매운 칩. 맥주 안주로 좋지만 매운 걸 못 먹으면 주의.', mentions: 1, tags: ['매운맛'] },
  { id: 'any-donbei', chain: 'any', category: 'meal', name: '돈베이 키츠네 우동', nameJa: 'どん兵衛 きつねうどん', priceYen: 220, review: '달콤한 유부와 진한 국물. 숙소에서 뜨거운 물만 부으면 완성되는 야식.', mentions: 1, tags: ['컵라면', '야식'], video: { id: 'ElxrHLsaSZ8', t: 399 } },
  { id: 'any-meiji-gyunyu', chain: 'any', category: 'drink', name: '메이지 오이시이 규뉴', nameJa: '明治 おいしい牛乳', priceYen: 190, review: '일본 우유의 기준. 고소하고 깔끔해서 푸딩·빵과 함께 마시기 좋아요.', mentions: 1, tags: ['우유'] },
  { id: 'any-takachiho-latte', chain: 'any', category: 'drink', name: '타카치호 목장 카페라떼', nameJa: '高千穂牧場 カフェラテ', priceYen: 170, review: '규슈 타카치호 목장 우유로 만든 컵 라떼. 진하고 달콤한 맛.', mentions: 1, tags: ['규슈', '커피'] },
  // ── 추가 추천 (일본 편의점 대표 인기템 · 후쿠오카·규슈 명물) ──
  { id: 'seven-nanachiki', chain: 'seven', category: 'hot', name: '나나치키', nameJa: 'ななチキ', priceYen: 190, review: '세븐일레븐 계산대 핫스낵. 겉은 바삭하고 속은 육즙이 가득해서 파미치키와 비교해 먹는 재미가 있어요.', mentions: 1, tags: ['핫스낵'] },
  { id: 'seven-cafe', chain: 'seven', category: 'drink', name: '세븐카페 커피', nameJa: 'セブンカフェ', priceYen: 150, review: '셀프 머신에서 바로 내려주는 커피. 가격 대비 맛이 좋아 아침이나 이동 중에 가볍게 마시기 좋아요.', mentions: 1, tags: ['커피', '아이스·핫'] },
  { id: 'lawson-l-chiki', chain: 'lawson', category: 'hot', name: 'L치키', nameJa: 'Lチキ', priceYen: 230, review: '로손의 대표 치킨. 부드러운 살코기에 간이 잘 배어서 한국 치킨과는 또 다른 담백한 매력.', mentions: 1, tags: ['핫스낵'] },
  { id: 'lawson-basque-cheesecake', chain: 'lawson', category: 'sweets', name: '바스치(바스크 치즈케이크)', nameJa: 'バスチー', priceYen: 250, review: '진하고 꾸덕한 바스크 치즈케이크. 로손 디저트 중 손꼽히는 인기템이라 놓치기 아까워요.', mentions: 1, tags: ['치즈케이크', '디저트'] },
  { id: 'lawson-akuma-onigiri', chain: 'lawson', category: 'onigiri', name: '악마의 주먹밥', nameJa: '悪魔のおにぎり', priceYen: 160, review: '튀김 부스러기와 간장 풍미가 중독적인 주먹밥. 한 번 먹으면 계속 생각나는 맛으로 유명해요.', mentions: 1, tags: ['중독', '인기'] },
  { id: 'fm-yakiimo', chain: 'familymart', category: 'snack', name: '군고구마', nameJa: '焼き芋', priceYen: 250, review: '겨울 한정으로 계산대 옆에서 구워 파는 고구마. 달고 촉촉해서 추운 날 따뜻한 간식으로 딱이에요.', mentions: 1, tags: ['겨울 제철', '고구마'] },
  { id: 'any-black-thunder', chain: 'any', category: 'snack', name: '블랙썬더', nameJa: 'ブラックサンダー', priceYen: 60, review: '바삭한 쿠키 크런치가 들어간 초코바. 개당 가격이 싸서 선물용으로 많이 사 가요.', mentions: 1, tags: ['초콜릿', '선물'] },
  { id: 'any-gari-gari-kun', chain: 'any', category: 'sweets', name: '가리가리군', nameJa: 'ガリガリ君', priceYen: 100, review: '일본 국민 아이스바. 소다맛이 기본이고 기간 한정 맛도 자주 나와서 골라 먹는 재미.', mentions: 1, tags: ['아이스', '국민템'] },
  { id: 'any-yukimi-daifuku', chain: 'any', category: 'sweets', name: '유키미 다이후쿠', nameJa: '雪見だいふく', priceYen: 180, review: '쫀득한 떡에 바닐라 아이스를 감싼 디저트. 따뜻한 방에서 먹는 겨울 아이스로 인기예요.', mentions: 1, tags: ['아이스', '모찌'] },
  { id: 'any-papico', chain: 'any', category: 'sweets', name: '파피코', nameJa: 'パピコ', priceYen: 150, review: '반으로 나눠 먹는 튜브형 아이스. 일행과 하나씩 나눠 먹기 좋아요.', mentions: 1, tags: ['아이스', '나눠먹기'] },
  { id: 'any-kinoko-takenoko', chain: 'any', category: 'snack', name: '키노코노야마 / 타케노코노사토', nameJa: 'きのこの山・たけのこの里', priceYen: 220, review: '일본 과자 논쟁의 주인공. 둘 다 사서 직접 취향을 가려 보세요.', mentions: 1, tags: ['초콜릿', '선물'] },
  { id: 'any-cup-noodle', chain: 'any', category: 'meal', name: '컵누들', nameJa: 'カップヌードル', priceYen: 230, review: '원조 컵라면. 오리지널·시푸드·카레 등 기본 맛부터 한정 맛까지 숙소 야식에 무난해요.', mentions: 1, tags: ['컵라면', '야식'] },
  { id: 'any-ufo-yakisoba', chain: 'any', category: 'meal', name: 'UFO 야키소바', nameJa: 'UFO 焼そば', priceYen: 230, review: '달짝지근한 소스의 볶음면. 면을 삶고 물을 버리는 방식이라 한국의 볶음면과 비슷하게 먹어요.', mentions: 1, tags: ['컵라면', '야식'] },
  { id: 'any-lemondo', chain: 'any', category: 'alcohol', name: '레몬도(레몬 사와)', nameJa: '檸檬堂', priceYen: 170, review: '진짜 레몬 맛이 살아 있는 츄하이. 숙소에서 한잔하기에 일본 편의점 술 중 인기가 높아요.', mentions: 1, tags: ['술', '츄하이'] },
  { id: 'any-horoyoi', chain: 'any', category: 'alcohol', name: '호로요이', nameJa: 'ほろよい', priceYen: 150, review: '도수가 3% 정도로 낮아서 부담 없이 마시는 과일 츄하이. 복숭아·포도 맛이 무난해요.', mentions: 1, tags: ['술', '저도수'] },
  { id: 'any-ayataka', chain: 'any', category: 'drink', name: '아야타카', nameJa: '綾鷹', priceYen: 160, review: '깔끔한 녹차 페트병. 라멘이나 튀김 같은 느끼한 식사 뒤에 마시면 개운해요.', mentions: 1, tags: ['녹차'] },
  { id: 'any-pocky', chain: 'any', category: 'snack', name: '포키', nameJa: 'ポッキー', priceYen: 160, review: '초코를 입힌 스틱 과자. 한국에서도 팔지만 일본에서는 기간 한정 맛이 많아요.', mentions: 1, tags: ['초콜릿'] },
  { id: 'any-umakatcha', chain: 'any', category: 'meal', name: '우마캇차', nameJa: 'うまかっちゃん', priceYen: 140, review: '규슈 사람들의 소울푸드 돈코츠 봉지라면. 후쿠오카에서 사면 현지 느낌이 확실해요.', mentions: 1, tags: ['후쿠오카·규슈', '봉지라면'] },
  { id: 'any-black-montblanc', chain: 'any', category: 'sweets', name: '블랙몽블랑', nameJa: 'ブラックモンブラン', priceYen: 130, review: '바삭한 초코 코팅과 쿠키 알갱이가 들어간 규슈 대표 아이스바. 이 지역 편의점에서 쉽게 보여요.', mentions: 1, tags: ['후쿠오카·규슈', '아이스'] },
  { id: 'any-menbei', chain: 'any', category: 'snack', name: '멘베이', nameJa: 'めんべい', priceYen: 200, review: '명란 풍미를 입힌 후쿠오카 대표 센베. 매콤 고소해서 맥주 안주이자 가벼운 선물로도 좋아요.', mentions: 1, tags: ['후쿠오카·규슈', '명란', '선물'] },
  // ── 주류 (편의점에서 사 숙소에서 마시기 좋은 것) ──
  { id: 'any-asahi-namajokki', chain: 'any', category: 'alcohol', name: '아사히 슈퍼드라이 생맥주 캔', nameJa: 'アサヒ スーパードライ 生ジョッキ缶', priceYen: 250, review: '뚜껑을 열면 거품이 부풀어 올라 생맥주처럼 마실 수 있는 캔. 일본 편의점 맥주 입문용으로 많이 사요.', mentions: 1, tags: ['맥주', '거품 캔'] },
  { id: 'any-kirin-ichiban', chain: 'any', category: 'alcohol', name: '기린 이치방시보리', nameJa: 'キリン 一番搾り', priceYen: 230, review: '깔끔하고 부드러운 맥주. 튀김·치킨 같은 편의점 안주와 무난하게 어울려요.', mentions: 1, tags: ['맥주'] },
  { id: 'any-premium-malts', chain: 'any', category: 'alcohol', name: '더 프리미엄 몰츠', nameJa: 'ザ・プレミアム・モルツ', priceYen: 250, review: '풍부한 몰트 향과 진한 맛으로 인기 있는 산토리 프리미엄 맥주.', mentions: 1, tags: ['맥주'] },
  { id: 'any-yebisu', chain: 'any', category: 'alcohol', name: '에비스 맥주', nameJa: 'ヱビスビール', priceYen: 260, review: '쌉쌀하고 묵직한 풍미의 프리미엄 맥주. 숙소에서 천천히 마시기 좋아요.', mentions: 1, tags: ['맥주'] },
  { id: 'any-kaku-highball', chain: 'any', category: 'alcohol', name: '카쿠 하이볼 캔', nameJa: 'サントリー 角ハイボール缶', priceYen: 190, review: '위스키 소다를 캔에 담은 하이볼. 튀김이나 오뎅과 같이 마시면 잘 어울려요.', mentions: 1, tags: ['하이볼'] },
  { id: 'any-iichiko-highball', chain: 'any', category: 'alcohol', name: '이이치코 시타마치 하이볼', nameJa: 'いいちこ 下町のハイボール', priceYen: 200, review: '규슈 오이타의 보리소주로 만든 하이볼. 가볍고 깔끔해서 규슈 여행 기념으로 한 번 사 볼 만해요.', mentions: 1, tags: ['후쿠오카·규슈', '하이볼'] },
  { id: 'any-strong-zero', chain: 'any', category: 'alcohol', name: '스트롱제로 더블레몬', nameJa: 'ストロングゼロ ダブルレモン', priceYen: 170, review: '도수 9%의 레몬 츄하이. 맛은 상큼하지만 도수가 높으니 천천히 마셔요.', mentions: 1, tags: ['츄하이', '고도수'] },
  { id: 'any-hyoketsu', chain: 'any', category: 'alcohol', name: '효케츠 레몬', nameJa: 'キリン 氷結 レモン', priceYen: 160, review: '과즙 맛이 살아 있는 대표 츄하이. 레몬·자몽 등 맛이 다양하고 도수는 낮은 편이에요.', mentions: 1, tags: ['츄하이'] },
  { id: 'any-oncup-ozeki', chain: 'any', category: 'alcohol', name: '원컵 오제키', nameJa: 'ワンカップ大関', priceYen: 260, review: '컵에 담긴 일본 사케. 데워 마실 수 있는 일본 편의점 술의 상징 같은 상품이에요.', mentions: 1, tags: ['사케'] },
];
