import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSql } from "@/lib/db";
import { getWorkspaceId, isSameOrigin } from "@/lib/workspace-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizedCompany(value: string) { return value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim(); }
function normalizedWebsite(value: string) { try { return value.trim() ? new URL(value).hostname.toLowerCase().replace(/^www\./, "") : ""; } catch { return ""; } }

const agents = [
  { key: "lead_finder", name: "Lead Finder" },
  { key: "lead_enrichment", name: "Lead Enrichment" },
  { key: "lead_scoring", name: "Lead Scoring" },
  { key: "outreach", name: "Outreach Drafts", availability: "connected" },
  { key: "outbound_delivery", name: "Outbound Delivery", availability: "not_connected" },
  { key: "reply_followup", name: "Reply & Follow-up", availability: "not_connected" },
];

async function authorize(request: Request) {
  if (!isSameOrigin(request)) return { response: NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Cloud database is not configured." }, { status: 503 }) };
  try {
    const workspaceId = await getWorkspaceId(request);
    if (!workspaceId) return { response: NextResponse.json({ error: "Workspace session is invalid or expired." }, { status: 401 }) };
    return { workspaceId };
  } catch {
    return { response: NextResponse.json({ error: "Workspace authorization failed." }, { status: 503 }) };
  }
}

async function event(sql: ReturnType<typeof getSql>, workspaceId: string, workflowId: string, taskId: string, agent: string, type: string, message: string, details: Record<string, unknown> = {}) {
  await sql`insert into agent_events (workspace_id, workflow_id, task_id, agent_key, event_type, message, details) values (${workspaceId}, ${workflowId}::uuid, ${taskId}::uuid, ${agent}, ${type}, ${message.slice(0, 500)}, ${JSON.stringify(details)}::jsonb)`;
}

async function beginTask(sql: ReturnType<typeof getSql>, workspaceId: string, workflowId: string, agent: string, input: Record<string, unknown>) {
  const rows = await sql`insert into agent_tasks (workspace_id, workflow_id, agent_key, status, input, started_at, attempt_count) values (${workspaceId}, ${workflowId}::uuid, ${agent}, 'running', ${JSON.stringify(input)}::jsonb, now(), 1) returning id`;
  const id = String(rows[0].id);
  await event(sql, workspaceId, workflowId, id, agent, "started", agents.find(item => item.key === agent)?.name + " started.", input);
  return id;
}

async function finishTask(sql: ReturnType<typeof getSql>, workspaceId: string, workflowId: string, taskId: string, agent: string, output: Record<string, unknown>, message: string) {
  await sql`update agent_tasks set status='completed', output=${JSON.stringify(output)}::jsonb, finished_at=now(), updated_at=now() where id=${taskId}::uuid and workspace_id=${workspaceId}`;
  await event(sql, workspaceId, workflowId, taskId, agent, "completed", message, output);
}

async function failTask(sql: ReturnType<typeof getSql>, workspaceId: string, workflowId: string, taskId: string, agent: string, error: string) {
  await sql`update agent_tasks set status='failed', error_message=${error.slice(0, 500)}, finished_at=now(), updated_at=now() where id=${taskId}::uuid and workspace_id=${workspaceId}`;
  await event(sql, workspaceId, workflowId, taskId, agent, "failed", error.slice(0, 500));
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if ("response" in auth) return auth.response;
  try {
    const sql = getSql();
    const [tasks, events, counts] = await Promise.all([
      sql`select id, workflow_id, agent_key, status, input, output, error_message, attempt_count, started_at, finished_at, created_at, updated_at from agent_tasks where workspace_id=${auth.workspaceId} order by created_at desc limit 40`,
      sql`select id, workflow_id, task_id, agent_key, event_type, message, details, created_at from agent_events where workspace_id=${auth.workspaceId} order by created_at desc, id desc limit 60`,
      sql`select count(*)::int as total, count(*) filter (where verification='verified')::int as verified, coalesce(round(avg(lead_score)),0)::int as average_lead_score, coalesce(round(avg(completeness_score)),0)::int as average_completeness from prospects where workspace_id=${auth.workspaceId}`
    ]);
    return NextResponse.json({ ok: true, tasks, events, prospects: counts[0] || { total: 0, verified: 0 }, agents });
  } catch {
    return NextResponse.json({ error: "Could not load agent activity." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if ("response" in auth) return auth.response;
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Live discovery requires TAVILY_API_KEY in the hosting environment." }, { status: 503 });
  let body: { website?: unknown; profile?: { businessName?: unknown; industry?: unknown; description?: unknown } };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  if (typeof body.website !== "string" || body.website.length > 500) return NextResponse.json({ error: "Enter the business website first." }, { status: 400 });
  let source: URL;
  try { source = new URL(body.website); } catch { return NextResponse.json({ error: "Enter a valid website URL." }, { status: 400 }); }
  if (source.protocol !== "https:" || !source.hostname.includes(".") || source.username || source.password) return NextResponse.json({ error: "Use a public HTTPS business website." }, { status: 400 });
  const profile = {
    businessName: typeof body.profile?.businessName === "string" ? body.profile.businessName.trim().slice(0, 120) : "",
    industry: typeof body.profile?.industry === "string" ? body.profile.industry.trim().slice(0, 120) : "",
    description: typeof body.profile?.description === "string" ? body.profile.description.trim().slice(0, 400) : "",
  };
  const workflowId = randomUUID();
  const sql = getSql();
  let completed = 0;
  let saved = 0;
  let drafts = 0;
  const taskIds: Record<string, string> = {};

  try {
    const finderTask = await beginTask(sql, auth.workspaceId, workflowId, "lead_finder", { website: source.toString(), profile });
    taskIds.lead_finder = finderTask;
    const query = `companies that may need ${profile.industry || "the products or services"} offered by ${profile.businessName || source.hostname}. ${profile.description} Find potential business customers, buyers, distributors, and strategic partners. Official company websites preferred.`.trim();
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ api_key: apiKey, query, search_depth: "advanced", max_results: 10, include_answer: false, include_raw_content: false })
    });
    if (!response.ok) throw new Error(response.status === 429 ? "Tavily rate limit reached. Try again later." : "Tavily could not complete the live search.");
    const payload = await response.json() as { results?: Array<{ title?: unknown; url?: unknown; content?: unknown; score?: unknown }> };
    const raw = Array.isArray(payload.results) ? payload.results : [];
    await finishTask(sql, auth.workspaceId, workflowId, finderTask, "lead_finder", { query, resultsFound: raw.length }, `Live search returned ${raw.length} public results.`);
    completed++;

    const enrichTask = await beginTask(sql, auth.workspaceId, workflowId, "lead_enrichment", { inputResults: raw.length });
    taskIds.lead_enrichment = enrichTask;
    const candidates = raw.flatMap(item => {
      if (typeof item.url !== "string" || typeof item.title !== "string") return [];
      try {
        const u = new URL(item.url);
        if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".") || u.hostname.toLowerCase().replace(/^www\./, "") === source.hostname.toLowerCase().replace(/^www\./, "")) return [];
        if (/linkedin\.com|facebook\.com|instagram\.com|youtube\.com|wikipedia\.org|google\./i.test(u.hostname)) return [];
        const title = item.title.replace(/\s+[|–-]\s+.*$/, "").trim().slice(0, 100);
        if (title.length < 2) return [];
        return [{ company: title, website: u.origin, sourceUrl: u.toString(), notes: typeof item.content === "string" ? item.content.slice(0, 450) : "", searchScore: typeof item.score === "number" ? item.score : 0 }];
      } catch { return []; }
    });
    await finishTask(sql, auth.workspaceId, workflowId, enrichTask, "lead_enrichment", { candidates: candidates.length, note: "Public search snippets and source URLs only; contacts are not inferred and records remain unverified." }, `Enrichment prepared ${candidates.length} candidates from public snippets; none were marked verified.`);
    completed++;

    const scoreTask = await beginTask(sql, auth.workspaceId, workflowId, "lead_scoring", { candidates: candidates.length });
    taskIds.lead_scoring = scoreTask;
    const scored = candidates.map(item => {
      const score = Math.max(0, Math.min(100, Math.round(item.searchScore * 60 + (item.website ? 20 : 0) + (item.notes ? 20 : 0))));
      const completeness = (item.website ? 25 : 0) + (item.notes ? 30 : 0);
      const scoreBand = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
      return { ...item, company: item.company.slice(0, 100), score, completeness, scoreBand };
    }).sort((a,b)=>b.score-a.score);
    const savedRows: Array<{ id: string; company: string; website: string; source_url: string; notes: string; score: number; completeness: number; scoreBand: string }> = [];
    for (const item of scored) {
      const existing = await sql`select id, company, website from prospects where workspace_id=${auth.workspaceId}`;
      const duplicate = existing.find(row => normalizedCompany(String(row.company || "")) === normalizedCompany(item.company) || (!!normalizedWebsite(item.website) && normalizedWebsite(String(row.website || "")) === normalizedWebsite(item.website)));
      if (duplicate) {
        await event(sql, auth.workspaceId, workflowId, scoreTask, "lead_scoring", "duplicate_skipped", `Skipped possible duplicate: ${item.company}.`, { existingProspectId: duplicate.id, company: item.company, website: item.website });
        continue;
      }
      const inserted = await sql`insert into prospects (workspace_id, company, website, notes, source_url, verification, status, lead_score, completeness_score, score_band) values (${auth.workspaceId}, ${item.company}, ${item.website}, ${item.notes || "Found through public web research."}, ${item.sourceUrl}, 'unverified', 'new', ${item.score}, ${item.completeness}, ${item.scoreBand}) returning id, company, website, source_url, notes`;
      savedRows.push({ ...(inserted[0] as { id: string; company: string; website: string; source_url: string; notes: string }), score: item.score, completeness: item.completeness, scoreBand: item.scoreBand });
    }
    saved = savedRows.length;
    await finishTask(sql, auth.workspaceId, workflowId, scoreTask, "lead_scoring", { candidatesScored: scored.length, saved: savedRows.length, duplicatesSkipped: candidates.length - savedRows.length, topScores: savedRows.slice(0, 10).map(item => ({ company: item.company, score: item.score, scoreBand: item.scoreBand, completeness: item.completeness })) }, `Scored ${scored.length} candidates, saved ${savedRows.length} new records, and skipped ${candidates.length - savedRows.length} possible duplicates.`);
    completed++;

    const outreachTask = await beginTask(sql, auth.workspaceId, workflowId, "outreach", { prospectsToDraft: savedRows.length });
    taskIds.outreach = outreachTask;
    for (const item of savedRows) {
      const bodyText = `Hi there,\n\nI came across ${item.company} while researching businesses in this space. I’m reaching out from ${source.hostname} to explore whether there may be a relevant fit or partnership.\n\nWould you be open to a brief conversation?\n\nBest regards`;
      await sql`insert into outreach_drafts (workspace_id, prospect_id, company, channel, subject, body, status) values (${auth.workspaceId}, ${item.id}::uuid, ${item.company}, 'email', ${"Potential fit / partnership discussion"}, ${bodyText}, 'draft')`;
      drafts++;
    }
    await finishTask(sql, auth.workspaceId, workflowId, outreachTask, "outreach", { draftsCreated: drafts, delivery: "not_sent" }, `Created ${drafts} email drafts for review. No messages were sent.`);
    completed++;
    await sql`insert into agent_events (workspace_id, workflow_id, agent_key, event_type, message, details) values (${auth.workspaceId}, ${workflowId}::uuid, 'orchestrator', 'workflow_completed', 'Research workflow completed. Sending and reply automation are not connected.', ${JSON.stringify({ completedAgents: completed, savedProspects: saved, draftsCreated: drafts, pendingIntegrations: ["authorized outbound email", "inbox reply sync"] })}::jsonb)`;
    return NextResponse.json({ ok: true, workflowId, completedAgents: completed, savedProspects: saved, draftsCreated: drafts, message: "Research completed. Review unverified prospects and drafts before use; nothing was sent." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Agent workflow failed.";
    for (const [agent, taskId] of Object.entries(taskIds)) {
      try {
        const rows = await sql`select status from agent_tasks where id=${taskId}::uuid and workspace_id=${auth.workspaceId}`;
        if (rows[0]?.status === "running") await failTask(sql, auth.workspaceId, workflowId, taskId, agent, message);
      } catch {}
    }
    try { await sql`insert into agent_events (workspace_id, workflow_id, agent_key, event_type, message) values (${auth.workspaceId}, ${workflowId}::uuid, 'orchestrator', 'workflow_failed', ${message.slice(0,500)})`; } catch {}
    return NextResponse.json({ error: message, workflowId }, { status: 502 });
  }
}
