-- Persist lead qualification and record completeness for every prospect.
ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS lead_score integer NOT NULL DEFAULT 0 CHECK (lead_score BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS completeness_score integer NOT NULL DEFAULT 0 CHECK (completeness_score BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS score_band text NOT NULL DEFAULT 'cold' CHECK (score_band IN ('hot', 'warm', 'cold'));

CREATE INDEX IF NOT EXISTS prospects_workspace_score_idx
  ON prospects (workspace_id, lead_score DESC, created_at DESC);
