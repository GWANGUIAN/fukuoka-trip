ALTER TABLE photos ADD COLUMN location_name TEXT;
ALTER TABLE photos ADD COLUMN location_source TEXT;
ALTER TABLE photos ADD COLUMN google_place_id TEXT;
ALTER TABLE photos ADD COLUMN latitude REAL;
ALTER TABLE photos ADD COLUMN longitude REAL;
ALTER TABLE photos ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
