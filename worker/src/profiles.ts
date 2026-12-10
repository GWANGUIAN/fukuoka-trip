import { HttpError, json, type Env } from './http';

export async function listProfiles(env: Env) {
  const { results } = await env.DB.prepare('SELECT member, image, content_type FROM member_profiles').all<{ member: string; image: number[]; content_type: string }>();
  const profiles = Object.fromEntries(results.map(row => {
    const bytes = new Uint8Array(row.image);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return [row.member, `data:${row.content_type};base64,${btoa(binary)}`];
  }));
  return json({ profiles }, 200, { 'Cache-Control': 'private, no-store' });
}

export async function updateProfile(req: Request, env: Env, member: string) {
  if (req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM member_profiles WHERE member = ?1').bind(member).run();
  } else {
    const form = await req.formData().catch(() => { throw new HttpError(400, '업로드 형식이 잘못됐어요'); });
    const image = form.get('image');
    if (!(image instanceof File) || !image.size) throw new HttpError(400, '사진을 선택해 주세요');
    if (image.size > 200 * 1024) throw new HttpError(413, '프로필 사진이 너무 커요');
    const bytes = new Uint8Array(await image.arrayBuffer());
    const webp = image.type === 'image/webp' && new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' && new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP';
    const jpeg = image.type === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!webp && !jpeg) throw new HttpError(415, '지원하지 않는 이미지 형식이에요');
    await env.DB.prepare('INSERT INTO member_profiles (member, image, content_type) VALUES (?1, ?2, ?3) ON CONFLICT(member) DO UPDATE SET image = excluded.image, content_type = excluded.content_type').bind(member, Array.from(bytes), image.type).run();
  }
  return listProfiles(env);
}
