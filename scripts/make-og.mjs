// 그림과 글자가 함께 생성된 공유 이미지 원본을 표준 크기로 출력한다.
import sharp from 'sharp';
await sharp('assets/og-illustration.webp').resize(1200, 630, { fit: 'cover' }).png().toFile('public/og-image.png');
