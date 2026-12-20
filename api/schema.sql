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
slots(i,name,pace) AS (VALUES (1,'RocketPear',13),(2,'SalsaSam',19),(3,'BeanThere',31),(4,'LoafCoach',44),(5,'SlowKiwi',50))
INSERT OR IGNORE INTO rivals(size,slot,nickname,ms)
SELECT n,i,name,min(410000, round((31+n*4.9)*pace*100)) + abs(random()%3900) FROM sizes CROSS JOIN slots;

-- Repair only impossible legacy practice times. Reruns preserve all valid times.
UPDATE rivals
SET ms=min(410000, round((31+size*4.9)*5000)) + abs(random()%3900)
WHERE slot=5 AND nickname='SlowKiwi' AND ms>=420000;

-- A challenge is a snapshot of the winner's public name at payment.
-- Never put the player cookie, shopping list or a failed attempt on a card.
CREATE TABLE IF NOT EXISTS challenges (
  attempt TEXT PRIMARY KEY REFERENCES attempts(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS record_challenge
AFTER UPDATE OF finished ON attempts
WHEN OLD.finished IS NULL AND NEW.finished IS NOT NULL AND NEW.points IS NOT NULL
BEGIN
  INSERT INTO challenges (attempt,nickname)
  SELECT NEW.id,nickname FROM players WHERE id=NEW.player;
END;
CREATE INDEX IF NOT EXISTS player_best ON attempts(player,points DESC,ms,finished) WHERE points IS NOT NULL;
