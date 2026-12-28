/** 사진·캡처에서 QR을 찾아 내용과 위치를 돌려준다 (jsQR은 필요할 때만 불러온다) */
export async function scanQr(file: File) {
  const { default: jsQR } = await import('jsqr');
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('이미지를 열 수 없어요');
  });
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();

  const found = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
  if (!found) throw new Error('QR 코드를 찾지 못했어요. QR이 또렷하게 보이는 캡처를 올려 주세요');
  return { canvas, text: found.data, location: found.location };
}

/** 문자열 → QR 이미지 주소 */
export async function qrImage(text: string) {
  const { default: qrcode } = await import('qrcode-generator');
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createDataURL(8, 32);
}
