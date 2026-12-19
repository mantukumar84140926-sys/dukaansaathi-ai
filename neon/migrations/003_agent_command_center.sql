-- LeadHunt AI: durable agent orchestration and observable activity foundation.
-- Additive migration; existing prospects, drafts and workspace sessions are untouched.

create table if not exists agent_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  workflow_id uuid not null,
  agent_key text not null check (char_length(agent_key) between 1 and 80),
  status text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  input jsonb not null default '{}'::jsonb,
  output jsonb not null default '{}'::jsonb,
  error_message text not null default '',
  attempt_count integer not null default 0 check (attempt_count >= 0),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists agent_tasks_workspace_created_idx
  on agent_tasks (workspace_id, created_at desc);
create index if not exists agent_tasks_workflow_idx
  on agent_tasks (workspace_id, workflow_id, created_at);
create index if not exists agent_tasks_status_idx
  on agent_tasks (workspace_id, status, updated_at desc);

create table if not exists agent_events (
  id bigserial primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  workflow_id uuid,
  task_id uuid references agent_tasks(id) on delete set null,
  agent_key text not null check (char_length(agent_key) between 1 and 80),
  event_type text not null check (char_length(event_type) between 1 and 80),
  message text not null check (char_length(message) between 1 and 500),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists agent_events_workspace_created_idx
  on agent_events (workspace_id, created_at desc, id desc);
create index if not exists agent_events_workflow_idx
  on agent_events (workspace_id, workflow_id, created_at, id);
create index if not exists agent_events_task_idx
  on agent_events (task_id, created_at, id);
