-- LeadHunt AI initial PostgreSQL schema.
-- Apply only to the dedicated LeadHunt AI Neon project.
-- This migration is not applied automatically by Next.js.

create extension if not exists pgcrypto;

create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now()
);

create table if not exists prospects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  company text not null check (char_length(company) between 1 and 100),
  contact text not null default '',
  website text not null default '',
  email text not null default '',
  notes text not null default '',
  source_url text not null default '',
  verification text not null default 'unverified'
    check (verification in ('unverified', 'verified')),
  status text not null default 'new'
    check (status in ('new', 'qualified', 'contacted', 'in_conversation')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists prospects_workspace_created_idx
  on prospects (workspace_id, created_at desc);
create index if not exists prospects_workspace_company_idx
  on prospects (workspace_id, lower(company));

create table if not exists outreach_drafts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  prospect_id uuid references prospects(id) on delete set null,
  channel text not null
    check (channel in ('email', 'linkedin', 'whatsapp', 'instagram')),
  subject text not null default '',
  body text not null check (char_length(body) <= 12000),
  status text not null default 'draft'
    check (status in ('draft', 'approved', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists outreach_drafts_workspace_created_idx
  on outreach_drafts (workspace_id, created_at desc);
