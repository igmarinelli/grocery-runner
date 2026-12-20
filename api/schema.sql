CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY, nickname TEXT UNIQUE NOT NULL, history TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY, player TEXT NOT NULL REFERENCES players(id),
  wanted TEXT NOT NULL, created INTEGER NOT NULL, started INTEGER, finished INTEGER,
  points INTEGER, ms INTEGER, size INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS by_score ON attempts(size,points DESC,ms,finished);
CREATE INDEX IF NOT EXISTS by_age ON attempts(created);
CREATE INDEX IF NOT EXISTS by_player ON attempts(player,created);

-- Stable practice targets. No player identities or completed runs are invented.
CREATE TABLE IF NOT EXISTS rivals (
  size INTEGER NOT NULL, slot INTEGER NOT NULL, nickname TEXT NOT NULL, ms INTEGER NOT NULL,
  PRIMARY KEY(size,slot)
);
WITH sizes(n) AS (VALUES(8),(9),(10),(11),(12)),
slots(i,name,pace) AS (VALUES (1,'RocketPear',13),(2,'SalsaSam',19),(3,'BeanThere',31),(4,'LoafCoach',44),(5,'SlowKiwi',62))
INSERT OR IGNORE INTO rivals(size,slot,nickname,ms)
SELECT n,i,name,round((31+n*4.9)*pace*100) + abs(random()%3900) FROM sizes CROSS JOIN slots;
