-- Public contact enrichment evidence for LeadHut AI prospects.
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS email_source_url text NOT NULL DEFAULT '';
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS contact_source_url text NOT NULL DEFAULT '';
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS enrichment_status text NOT NULL DEFAULT 'pending';
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS enrichment_evidence jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS enriched_at timestamptz;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'prospects_enrichment_status_check') THEN
    ALTER TABLE public.prospects
      ADD CONSTRAINT prospects_enrichment_status_check
      CHECK (enrichment_status = ANY (ARRAY['pending','enriched','no_public_contact','partial','failed']));
  END IF;
END $$;
