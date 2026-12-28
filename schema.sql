-- 2027 Stranger Pact: D1 schema (safe to run more than once)

CREATE TABLE IF NOT EXISTS pacts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  goal        TEXT    NOT NULL,
  lang        TEXT    NOT NULL,            -- 'ar' | 'en'
  country     TEXT,                        -- 2-letter code, e.g. 'SA' (null if unknown)
  visitor     TEXT    NOT NULL,            -- daily-salted hash, never a raw IP
  created_at  INTEGER NOT NULL,            -- ms since epoch
  reports     INTEGER NOT NULL DEFAULT 0,
  hidden      INTEGER NOT NULL DEFAULT 0   -- 1 = hidden after 2 reports
);

CREATE INDEX IF NOT EXISTS idx_pacts_feed    ON pacts (hidden, id DESC);
CREATE INDEX IF NOT EXISTS idx_pacts_visitor ON pacts (visitor);
CREATE INDEX IF NOT EXISTS idx_pacts_created ON pacts (created_at);

CREATE TABLE IF NOT EXISTS reports (
  pact_id     INTEGER NOT NULL,
  reporter    TEXT    NOT NULL,            -- daily-salted hash
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (pact_id, reporter)
);

CREATE INDEX IF NOT EXISTS idx_reports_reporter ON reports (reporter);

-- A counter that never goes down, even when old goals are deleted.
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value INTEGER NOT NULL
);

INSERT OR IGNORE INTO meta (key, value) VALUES ('total', 0);
