# LeadHunt AI

LeadHunt AI is an early-stage, approval-first prospect research workspace built with Next.js.

## What works today

- Public homepage analyzer: extracts visible website metadata, headings, language and business keywords from a URL submitted by the user.
- Buyer research planner: suggests industry-specific audience segments, decision-maker roles and targeted Google, Bing and LinkedIn search links.
- Tavily live web search: the server-side `/api/buyer-search` route requires a valid workspace session and returns up to five web results per request when `TAVILY_API_KEY` is configured. Results include source URLs and snippets and must be reviewed by a person.
- Prospect pipeline: manually add researched businesses, detect possible duplicates by company, email or website, store source URLs and a self-attested verification status.
- Qualification checklist: transparent 0–100 completeness/evidence score with High, Medium and Low priority labels. This is not a prediction of purchase intent.
- Pipeline controls: search by company/contact/email, filter by priority and status, edit saved prospects, sort by score, update prospect status and export records as CSV.
- Outreach draft workspace: creates editable, template-based drafts for Email, LinkedIn, WhatsApp and Instagram; drafts can be saved, edited, approved for record-keeping, copied and exported. After a user sends a message outside LeadHunt, they can mark it as manually sent; this only updates the tracker and does not send anything. Drafts sync to the token-protected Neon workspace when connected, with a browser copy retained. Email drafts can open a prefilled Gmail compose window for manual review and sending; this is a browser handoff, not Gmail API integration. No messages are sent by LeadHunt AI.
- AI Sales Agent profile: stores the business offer, ideal customer, approved proof/FAQs, minimum price floor, maximum discount and autonomy preference in the token-protected Neon workspace.
- Customer reply assistant: when `OPENAI_API_KEY` is configured, generates a suggested reply from the saved business profile and a pasted customer message. The owner must review and send it manually; there is no outbound messaging integration.
- Free demo limits: up to 20 prospects and 10 saved drafts in the current browser.

## Important limitations

- Website analysis remains browser-local. Account login is not full email-based authentication and there is no account recovery. A high-entropy 180-day workspace token is stored in the browser; only its SHA-256 hash is stored in Neon. Prospect and outreach-draft APIs are scoped to that workspace. Existing local prospects and drafts are migrated when the workspace first connects. This is a lightweight token-based workspace, not mature account authentication. The existing Supabase draft at `supabase/schema-draft.sql` is separate and is not used by Neon.
- Live web search is a research aid, not a verified buyer feed. Search snippets and relevance scores do not prove that a company is a buyer or that contact details are current.
- Qualification is a transparent checklist score, not an AI prediction or proof of purchase intent.
- Existing outreach drafts remain template-based. The new AI reply assistant is a draft generator only; it does not read inboxes, contact customers, send messages, negotiate live, issue quotes/contracts or close payments. Gmail OAuth integration is implemented on the working branch with the restricted Gmail compose scope. After the Google OAuth client, redirect URI, encryption key and database migration are configured, approved email drafts can be saved to Gmail Drafts; LeadHunt does not send them. Outbound sending and inbox reading are not implemented. WhatsApp, LinkedIn and Instagram integrations are not connected. The Email “Open in Gmail” action only opens a prefilled Gmail compose page; the user must review and click Send in Gmail. Nothing is sent automatically.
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
- `OPENAI_API_KEY` — server-side OpenAI API key required for AI customer reply drafts. Never expose or commit the value.
- `OPENAI_MODEL` — optional model name; defaults to `gpt-4o-mini`.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — OAuth client credentials for the Gmail connection.
- `GOOGLE_REDIRECT_URI` — exact Google OAuth callback URL: `https://YOUR-LEADHUNT-DOMAIN/api/gmail/callback`; add the same URL to the Google OAuth client's authorized redirect URIs.
- `GOOGLE_TOKEN_ENCRYPTION_KEY` — base64-encoded 32-byte random key used to encrypt Gmail OAuth tokens at rest. Generate a unique key and keep it server-side.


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

1. Add durable abuse protection and usage controls around public search and workspace creation.
2. Add audit-friendly duplicate detection and recovery-safe prospect/draft migration; API-level prospect duplicate checks now supplement the dashboard check.
3. Add scheduled discovery, deduplication logs and opt-in notifications.
4. Add a secure Gmail OAuth/API integration or email provider with rate limits, consent checks, send logs and explicit human approval. The current Gmail compose handoff is a manual bridge only.
5. Verify the deployed database/workspace/prospect/draft routes end to end, then complete monitoring, privacy policy and terms before describing the app as production-ready.
