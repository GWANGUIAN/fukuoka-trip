CREATE TABLE IF NOT EXISTS stamps (
  member TEXT NOT NULL,
  place_id TEXT NOT NULL,
  earned_at TEXT NOT NULL,
  PRIMARY KEY (member, place_id)
);
