-- Approved Gmail delivery: reserve each draft atomically and keep opt-outs workspace-scoped.
ALTER TABLE outreach_drafts DROP CONSTRAINT IF EXISTS outreach_drafts_status_check;
ALTER TABLE outreach_drafts ADD CONSTRAINT outreach_drafts_status_check
  CHECK (status = ANY (ARRAY['draft','approved','sending','sent','archived']::text[]));

CREATE TABLE IF NOT EXISTS outreach_suppressions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email text NOT NULL,
  reason text NOT NULL DEFAULT 'user_opt_out',
  source text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT outreach_suppressions_email_nonempty CHECK (char_length(trim(email)) > 3)
);
CREATE UNIQUE INDEX IF NOT EXISTS outreach_suppressions_workspace_email_idx
  ON outreach_suppressions (workspace_id, lower(email));
