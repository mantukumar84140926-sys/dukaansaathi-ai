-- LeadHunt AI multi-tenant schema draft.
-- Review and apply only to a dedicated LeadHunt AI Supabase project.
-- This file has NOT been applied to any database.

create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.prospects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id),
  company text not null check (char_length(company) between 1 and 100),
  contact text not null default '',
  website text not null default '',
  email text not null default '',
  notes text not null default '',
  source_url text not null default '',
  verification text not null default 'unverified' check (verification in ('unverified', 'verified')),
  status text not null default 'new' check (status in ('new', 'qualified', 'contacted', 'in_conversation')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists prospects_workspace_created_idx
  on public.prospects (workspace_id, created_at desc);
create index if not exists prospects_workspace_company_idx
  on public.prospects (workspace_id, lower(company));

create table if not exists public.outreach_drafts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  prospect_id uuid references public.prospects(id) on delete set null,
  created_by uuid not null default auth.uid() references auth.users(id),
  channel text not null check (channel in ('email', 'linkedin', 'whatsapp', 'instagram')),
  subject text not null default '',
  body text not null check (char_length(body) <= 12000),
  status text not null default 'draft' check (status in ('draft', 'approved', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists outreach_drafts_workspace_created_idx
  on public.outreach_drafts (workspace_id, created_at desc);

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.prospects enable row level security;
alter table public.outreach_drafts enable row level security;

drop policy if exists "workspace owners can create workspaces" on public.workspaces;
create policy "workspace owners can create workspaces"
  on public.workspaces for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "members can view their workspaces" on public.workspaces;
create policy "members can view their workspaces"
  on public.workspaces for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = id and wm.user_id = (select auth.uid())
    )
  );

drop policy if exists "owners can update workspaces" on public.workspaces;
create policy "owners can update workspaces"
  on public.workspaces for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "members can view own membership" on public.workspace_members;
create policy "members can view own membership"
  on public.workspace_members for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "workspace owners can add members" on public.workspace_members;
create policy "workspace owners can add members"
  on public.workspace_members for insert to authenticated
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = (select auth.uid())
    )
  );

drop policy if exists "workspace owners can remove members" on public.workspace_members;
create policy "workspace owners can remove members"
  on public.workspace_members for delete to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = (select auth.uid())
    )
  );

drop policy if exists "workspace members can read prospects" on public.prospects;
create policy "workspace members can read prospects"
  on public.prospects for select to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ));

drop policy if exists "workspace members can add prospects" on public.prospects;
create policy "workspace members can add prospects"
  on public.prospects for insert to authenticated
  with check (
    created_by = (select auth.uid()) and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
    )
  );

drop policy if exists "workspace members can update prospects" on public.prospects;
create policy "workspace members can update prospects"
  on public.prospects for update to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ));

drop policy if exists "workspace members can delete prospects" on public.prospects;
create policy "workspace members can delete prospects"
  on public.prospects for delete to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ));

drop policy if exists "workspace members can read drafts" on public.outreach_drafts;
create policy "workspace members can read drafts"
  on public.outreach_drafts for select to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ));

drop policy if exists "workspace members can add drafts" on public.outreach_drafts;
create policy "workspace members can add drafts"
  on public.outreach_drafts for insert to authenticated
  with check (
    created_by = (select auth.uid()) and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
    )
  );

drop policy if exists "workspace members can update drafts" on public.outreach_drafts;
create policy "workspace members can update drafts"
  on public.outreach_drafts for update to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ));

drop policy if exists "workspace members can delete drafts" on public.outreach_drafts;
create policy "workspace members can delete drafts"
  on public.outreach_drafts for delete to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = workspace_id and wm.user_id = (select auth.uid())
  ));

grant select, insert, update, delete on public.workspaces to authenticated;
grant select, insert, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.prospects to authenticated;
grant select, insert, update, delete on public.outreach_drafts to authenticated;
