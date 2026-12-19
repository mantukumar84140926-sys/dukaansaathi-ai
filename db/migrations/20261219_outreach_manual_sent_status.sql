-- Add self-reported manual send tracking for approval-first outreach drafts.
-- This does not send email or prove delivery.
ALTER TABLE public.outreach_drafts
  ADD COLUMN IF NOT EXISTS sent_at timestamptz;

ALTER TABLE public.outreach_drafts
  DROP CONSTRAINT IF EXISTS outreach_drafts_status_check;

ALTER TABLE public.outreach_drafts
  ADD CONSTRAINT outreach_drafts_status_check
  CHECK (status = ANY (ARRAY['draft'::text, 'approved'::text, 'sent'::text, 'archived'::text]));
