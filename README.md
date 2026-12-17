# LeadHunt AI

LeadHunt AI is an early-stage, approval-first prospect research workspace built with Next.js.

## What works today

- Public homepage analyzer: extracts visible website metadata and business keywords from a URL submitted by the user.
- Buyer research planner: suggests audience segments and builds targeted Google, Bing and LinkedIn search links.
- Prospect pipeline: manually add researched businesses, check possible duplicates, store source URLs and a self-attested verification status.
- Qualification checklist: deterministic 0–100 completeness/evidence score with High, Medium and Low priority labels.
- Pipeline controls: search by company/contact/email, filter by priority and status, edit saved prospects, sort highest score first, update prospect status and export records as CSV.
- Outreach draft workspace: preview and edit draft copy; no messages are sent.

## Important limitations

- Buyer Discovery currently creates search links. It does not fetch live search results, scrape search engines, or automatically discover verified buyers.
- Qualification is a transparent checklist score, not an AI prediction or proof of purchase intent.
- Prospects and analysis are stored in the current browser's local storage. There is no account login, cloud database, or cross-device sync yet.
- Outbound email, WhatsApp, LinkedIn and other messaging integrations are not connected. Nothing is sent automatically.
- The app is not production-deployed from this repository yet.

## Trust and safety rules

- Do not promise guaranteed buyers, sales or revenue.
- Use permitted data sources and official provider APIs only.
- Keep credentials on the server; never expose API secrets in client-side code.
- Require human approval before every outbound message.
- Respect privacy, consent, anti-spam laws, platform terms and opt-out requests.
- Treat a lead as verified only after a person checks its source evidence.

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

1. Connect a compliant search provider through a server-side API key and display sourced results.
2. Add a secure cloud database, authentication and tenant-level row security.
3. Add scheduled discovery, deduplication logs and opt-in notifications.
4. Connect approved outreach channels with rate limits, consent checks and human approval.
5. Configure production deployment, monitoring, privacy policy and terms.

Third-party search, database, email and messaging services may have free-tier limits or paid usage. No provider costs are assumed to be zero.
