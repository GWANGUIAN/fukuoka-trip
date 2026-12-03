// 인증 좌표와 반경은 현장 실측 전 잠정값. 근거와 검증 절차는 docs/STAMP_RALLY.md 참고.
export const stampPlaces = [
  { id: 'kushida', lat: 33.593357, lng: 130.411011, radius: 150 },
  { id: 'tochoji', lat: 33.594616, lng: 130.414169, radius: 150 },
  { id: 'kego', lat: 33.58775, lng: 130.3998, radius: 150 },
  { id: 'airport', lat: 33.58513, lng: 130.44417, radius: 450 },
  { id: 'ichiran-tenjin', lat: 33.5893, lng: 130.3968, radius: 150 },
  { id: 'akatan', lat: 33.5853, lng: 130.4032, radius: 150 },
  { id: 'maedaya-honten', lat: 33.5883, lng: 130.4231, radius: 150 },
] as const;

export const stampPlace = (id: string) => stampPlaces.find((place) => place.id === id);
