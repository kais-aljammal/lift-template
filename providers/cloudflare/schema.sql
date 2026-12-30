CREATE TABLE IF NOT EXISTS lift_state (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0), change_id TEXT, snapshot TEXT);
INSERT OR IGNORE INTO lift_state(id,revision) VALUES (1,0);
CREATE TABLE IF NOT EXISTS lift_notification (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0), data TEXT);
INSERT OR IGNORE INTO lift_notification(id,revision) VALUES (1,0);
