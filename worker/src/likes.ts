import { HttpError, json, nowIso, readJson, type Env } from './http';

interface LikeSummary { photoId: string; count: number; liked: number; commentCount: number }

export async function listPhotoLikes(env: Env, member: string) {
  const rows = await env.DB.prepare(`SELECT p.id AS photoId,
    (SELECT COUNT(*) FROM photo_likes l WHERE l.photo_id = p.id) AS count,
    EXISTS(SELECT 1 FROM photo_likes l WHERE l.photo_id = p.id AND l.member = ?1) AS liked,
    (SELECT COUNT(*) FROM photo_comments c WHERE c.photo_id = p.id) AS commentCount
    FROM photos p WHERE EXISTS(SELECT 1 FROM photo_likes l WHERE l.photo_id = p.id)
      OR EXISTS(SELECT 1 FROM photo_comments c WHERE c.photo_id = p.id)`).bind(member).all<LikeSummary>();
  return json({ likes: rows.results.map((row) => ({ ...row, liked: row.liked === 1 })) });
}

export async function setPhotoLike(env: Env, photoId: string, member: string, liked: boolean) {
  const photo = await env.DB.prepare('SELECT id FROM photos WHERE id = ?1').bind(photoId).first();
  if (!photo) throw new HttpError(404, '사진이 없어요');
  if (liked) {
    await env.DB.prepare('INSERT INTO photo_likes (photo_id, member, created_at) VALUES (?1, ?2, ?3) ON CONFLICT(photo_id, member) DO NOTHING')
      .bind(photoId, member, nowIso()).run();
  } else {
    await env.DB.prepare('DELETE FROM photo_likes WHERE photo_id = ?1 AND member = ?2').bind(photoId, member).run();
  }
  const row = await env.DB.prepare('SELECT COUNT(*) AS count, MAX(CASE WHEN member = ?2 THEN 1 ELSE 0 END) AS liked FROM photo_likes WHERE photo_id = ?1')
    .bind(photoId, member).first<{ count: number; liked: number | null }>();
  return json({ photoId, count: row?.count ?? 0, liked: row?.liked === 1 });
}

export async function listPhotoComments(env: Env, photoId: string) {
  const photo = await env.DB.prepare('SELECT id FROM photos WHERE id = ?1').bind(photoId).first();
  if (!photo) throw new HttpError(404, '사진이 없어요');
  const rows = await env.DB.prepare('SELECT id, member, body, created_at AS createdAt FROM photo_comments WHERE photo_id = ?1 ORDER BY created_at, id').bind(photoId).all();
  return json({ comments: rows.results });
}

export async function createPhotoComment(req: Request, env: Env, photoId: string, member: string) {
  const photo = await env.DB.prepare('SELECT id FROM photos WHERE id = ?1').bind(photoId).first();
  if (!photo) throw new HttpError(404, '사진이 없어요');
  const input = await readJson<{ body?: unknown }>(req);
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!body || body.length > 300) throw new HttpError(400, '댓글을 1자 이상 300자 이하로 입력해 주세요');
  const comment = { id: crypto.randomUUID(), member, body, createdAt: nowIso() };
  await env.DB.prepare('INSERT INTO photo_comments (id, photo_id, member, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(comment.id, photoId, member, body, comment.createdAt).run();
  return json(comment, 201);
}

export async function deletePhotoComment(env: Env, photoId: string, commentId: string, member: string) {
  const comment = await env.DB.prepare('SELECT member FROM photo_comments WHERE id = ?1 AND photo_id = ?2').bind(commentId, photoId).first<{ member: string }>();
  if (!comment) throw new HttpError(404, '댓글이 없어요');
  if (comment.member !== member) throw new HttpError(403, '작성한 사람만 댓글을 삭제할 수 있어요');
  await env.DB.prepare('DELETE FROM photo_comments WHERE id = ?1 AND photo_id = ?2 AND member = ?3').bind(commentId, photoId, member).run();
  return json({ ok: true });
}
