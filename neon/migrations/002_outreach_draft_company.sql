-- Preserve the prospect company label even if a prospect is later removed.
alter table outreach_drafts add column if not exists company text not null default '';
