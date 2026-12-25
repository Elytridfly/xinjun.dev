-- Every piece of editable content is one row. `data` holds the fields that
-- src/content/schema.ts defines for that `kind`.
CREATE TABLE entries (
  id         TEXT PRIMARY KEY,
  kind       TEXT NOT NULL,
  position   INTEGER NOT NULL,
  published  INTEGER NOT NULL DEFAULT 0,
  note       TEXT NOT NULL DEFAULT '',
  data       TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX entries_by_kind ON entries (kind, position);

-- Uploads. The bytes live in the FILES store under the same id.
CREATE TABLE files (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL,
  size        INTEGER NOT NULL,
  uploaded_at TEXT NOT NULL
);

CREATE TABLE guestbook (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  message    TEXT NOT NULL,
  approved   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX guestbook_by_state ON guestbook (approved, created_at);

-- One row per day, overwritten by each report, so the last report of a day stands.
CREATE TABLE homelab (
  day         TEXT PRIMARY KEY,
  queries     INTEGER NOT NULL,
  blocked     INTEGER NOT NULL,
  blocklist   INTEGER NOT NULL,
  reported_at TEXT NOT NULL
);

-- Small facts about the site itself, such as whether the starter content was loaded.
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
