-- One key/value table holds what the laptop keeps in data/*.json (see server/store.js).
CREATE TABLE IF NOT EXISTS kv (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);
