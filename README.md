# LeadHunt AI

LeadHunt AI is an early-stage, approval-first prospect research workspace built with Next.js.

## What works today

- Public homepage analyzer: extracts visible website metadata, headings, language and business keywords from a URL submitted by the user.
- Buyer research planner: suggests industry-specific audience segments, decision-maker roles and targeted Google, Bing and LinkedIn search links.
- Tavily live web search: the server-side `/api/buyer-search` route returns up to five web results per search request when `TAVILY_API_KEY` is configured. Results include source URLs and snippets and must be reviewed by a person.
- Prospect pipeline: manually add researched businesses, detect possible duplicates by company, email or website, store source URLs and a self-attested verification status.
- Qualification checklist: transparent 0–100 completeness/evidence score with High, Medium and Low priority labels. This is not a prediction of purchase intent.
- Pipeline controls: search by company/contact/email, filter by priority and status, edit saved prospects, sort by score, update prospect status and export records as CSV.
- Outreach draft workspace: creates editable, template-based drafts for Email, LinkedIn, WhatsApp and Instagram; drafts can be saved, edited, copied and exported. No messages are sent.
- Free demo limits: up to 20 prospects and 10 saved drafts in the current browser.

## Important limitations

- Prospects, website analysis and outreach drafts are currently stored in browser local storage. Account login, cloud persistence and cross-device sync are not connected yet. A Neon PostgreSQL connection helper and `/api/database-health` connectivity check are prepared. The initial SQL schema at `neon/migrations/001_initial.sql` has been applied successfully to the dedicated Neon project. It creates `workspaces`, `prospects`, and `outreach_drafts`. Prospect cloud APIs and passwordless browser workspace sessions are implemented. A high-entropy 180-day workspace token is stored in the browser; only its SHA-256 hash is stored in Neon. Prospect reads and writes are scoped to that workspace. The dashboard migrates existing local prospects when the new workspace is first created. This is not full email-based account authentication or account recovery. Outreach drafts and website analysis remain browser-local and are not yet synced. The existing Supabase draft at `supabase/schema-draft.sql` is separate and is not used by Neon.
- Live web search is a research aid, not a verified buyer feed. Search snippets and relevance scores do not prove that a company is a buyer or that contact details are current.
- Qualification is a transparent checklist score, not an AI prediction or proof of purchase intent.
- Outreach drafts are template-based, not AI-generated. Outbound email, WhatsApp, LinkedIn and Instagram integrations are not connected. Nothing is sent automatically.
- Pricing cards are informational UI only; billing and subscriptions are not connected.
- Production deployment and live end-to-end verification must be checked in the connected hosting project before the app is represented as production-ready.

## Trust and safety rules

- Do not promise guaranteed buyers, sales or revenue.
- Use permitted data sources and official provider APIs only.
- Keep credentials on the server; never expose API secrets in client-side code.
- Require human review before every outbound message.
- Respect privacy, consent, anti-spam laws, platform terms and opt-out requests.
- Treat a lead as verified only after a person checks its source evidence.

## Environment variables

- `TAVILY_API_KEY` — server-side key required for live buyer search. Configure it in the hosting provider's environment settings; never commit the value.
- `DATABASE_URL` — Neon PostgreSQL connection string. Keep it server-side and configure it in the hosting provider's environment settings; never commit the value.

Third-party search, database, email and messaging services may have free-tier limits or paid usage. No provider costs are assumed to be zero.

## Local development

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run lint
npm run build
```

## Next implementation phases

1. Add abuse protection and usage controls around the public search endpoint.
2. Verify the deployed `/api/database-health`, `/api/workspace`, and `/api/prospects` routes end to end; add rate limiting and account recovery, then migrate outreach drafts to cloud storage.
3. Add scheduled discovery, deduplication logs and opt-in notifications.
4. Connect approved outreach channels with rate limits, consent checks and human approval.
5. Configure and verify production deployment, monitoring, privacy policy and terms.
