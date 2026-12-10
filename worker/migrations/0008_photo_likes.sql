CREATE TABLE IF NOT EXISTS photo_likes (
  photo_id TEXT NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  member TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (photo_id, member)
);

CREATE TABLE IF NOT EXISTS photo_comments (
  id TEXT PRIMARY KEY,
  photo_id TEXT NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  member TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS photo_comments_photo_created ON photo_comments(photo_id, created_at, id);
