-- Store Gmail reply identities so inbox sync is idempotent per workspace.
ALTER TABLE workspace_sales_conversations
  ADD COLUMN IF NOT EXISTS gmail_message_id text,
  ADD COLUMN IF NOT EXISTS gmail_thread_id text,
  ADD COLUMN IF NOT EXISTS sender_email text,
  ADD COLUMN IF NOT EXISTS prospect_id uuid REFERENCES prospects(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS workspace_sales_conversations_gmail_message_idx
  ON workspace_sales_conversations (workspace_id, gmail_message_id)
  WHERE gmail_message_id IS NOT NULL;
