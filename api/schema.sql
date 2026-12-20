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

-- Approved starter results are leaderboard benchmarks only. Keep them out of
-- player identities, attempt analytics and shareable challenge snapshots.
CREATE TABLE IF NOT EXISTS starter_scores (
  nickname TEXT COLLATE NOCASE NOT NULL,
  size INTEGER NOT NULL CHECK(size BETWEEN 8 AND 12),
  ms INTEGER NOT NULL CHECK(ms > 0 AND ms < 420000),
  points INTEGER NOT NULL,
  PRIMARY KEY(nickname,size)
);
INSERT INTO starter_scores(nickname,size,ms,points) VALUES
  ('RocketPear',8,95015,865),
  ('RocketPear',9,100011,883),
  ('RocketPear',10,106477,889),
  ('RocketPear',11,113405,892),
  ('RocketPear',12,116979,917),
  ('SalsaSam',8,134420,641),
  ('SalsaSam',9,144883,648),
  ('SalsaSam',10,152756,664),
  ('SalsaSam',11,163088,672),
  ('SalsaSam',12,174097,678),
  ('BeanThere',8,220904,446),
  ('BeanThere',9,235970,461),
  ('BeanThere',10,251054,476),
  ('BeanThere',11,265287,492),
  ('BeanThere',12,279165,508),
  ('LoafCoach',8,311912,363),
  ('LoafCoach',9,331474,381),
  ('LoafCoach',10,353114,398),
  ('LoafCoach',11,373634,415),
  ('LoafCoach',12,397768,430),
  ('SlowKiwi',8,352328,342),
  ('SlowKiwi',9,377533,358),
  ('SlowKiwi',10,401926,375),
  ('SlowKiwi',11,410792,398),
  ('SlowKiwi',12,410336,425)
ON CONFLICT(nickname,size) DO NOTHING;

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
