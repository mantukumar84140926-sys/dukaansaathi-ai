-- Anonymous, high-entropy browser workspace credentials. Only token hashes are stored.
create table if not exists workspace_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  token_hash text not null unique check (char_length(token_hash) = 64),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists workspace_sessions_workspace_idx on workspace_sessions (workspace_id);
create index if not exists workspace_sessions_expiry_idx on workspace_sessions (expires_at);
