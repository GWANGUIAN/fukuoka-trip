import { HttpError, json, type Env } from './http';

// Visit Japan Web QR. 입국심사용 개인정보라 본인 것만 읽고 쓸 수 있다 (남의 QR을 읽는 경로는 없음).
const MAX_BYTES = 1024 * 1024;
const TYPES = ['image/png', 'image/webp', 'image/jpeg'];

/** R2 키: 멤버 이름의 UTF-8 hex (CLI로 넣을 때 한글 인코딩이 깨지지 않게) */
const keyOf = (member: string) => `vjw/${[...new TextEncoder().encode(member)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;

const reply = (image: string | null) => json({ image }, 200, { 'Cache-Control': 'private, no-store' });

function dataUrl(buf: ArrayBuffer, type: string) {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return `data:${type};base64,${btoa(binary)}`;
}

export async function getVjw(env: Env, member: string) {
  const obj = await env.PHOTOS.get(keyOf(member));
  return reply(obj ? dataUrl(await obj.arrayBuffer(), obj.httpMetadata?.contentType ?? 'image/png') : null);
}

export async function putVjw(req: Request, env: Env, member: string) {
  const form = await req.formData().catch(() => {
    throw new HttpError(400, '업로드 형식이 잘못됐어요');
  });
  const image = form.get('image');
  if (!(image instanceof File) || !image.size) throw new HttpError(400, 'QR 이미지를 선택해 주세요');
  if (image.size > MAX_BYTES) throw new HttpError(413, 'QR 이미지가 너무 커요');
  if (!TYPES.includes(image.type)) throw new HttpError(415, '지원하지 않는 이미지 형식이에요');
  const buf = await image.arrayBuffer();
  await env.PHOTOS.put(keyOf(member), buf, { httpMetadata: { contentType: image.type } });
  return reply(dataUrl(buf, image.type));
}

export async function deleteVjw(env: Env, member: string) {
  await env.PHOTOS.delete(keyOf(member));
  return reply(null);
}
