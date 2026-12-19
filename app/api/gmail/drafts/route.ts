import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { decryptGmailTokens, encryptGmailTokens, getFreshGmailAccessToken } from "@/lib/gmail-oauth";
import { getWorkspaceId, isSameOrigin } from "@/lib/workspace-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function base64Url(value: string) { return Buffer.from(value, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""); }
function header(value: string) { return value.replace(/[\r\n]/g, " ").trim(); }

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  try {
    const workspaceId = await getWorkspaceId(request);
    if (!workspaceId) return NextResponse.json({ error: "Workspace session is invalid or expired." }, { status: 401 });
    const body = await request.json() as Record<string, unknown>;
    const draftId = typeof body.draftId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.draftId) ? body.draftId : "";
    if (!draftId) return NextResponse.json({ error: "A valid saved draft ID is required." }, { status: 400 });
    const sql = getSql();
    const drafts = await sql`select d.subject, d.body, p.email
      from outreach_drafts d
      join prospects p on p.id = d.prospect_id and p.workspace_id = d.workspace_id
      where d.id = ${draftId}::uuid and d.workspace_id = ${workspaceId}
        and d.status = 'approved' and d.channel = 'email'
      limit 1`;
    if (!drafts.length) return NextResponse.json({ error: "Draft not found, not approved, or missing a valid linked prospect." }, { status: 403 });
    const to = String(drafts[0].email || "").trim();
    const subject = String(drafts[0].subject || "").trim().slice(0, 160);
    const message = String(drafts[0].body || "").trim().slice(0, 4000);
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(to) || !subject || !message) return NextResponse.json({ error: "The saved draft needs a valid recipient, subject and message." }, { status: 400 });
    const connections = await sql`select encrypted_tokens from workspace_gmail_connections where workspace_id = ${workspaceId} limit 1`;
    if (!connections.length) return NextResponse.json({ error: "Connect Gmail before saving drafts." }, { status: 409 });
    let tokens = decryptGmailTokens(String(connections[0].encrypted_tokens));
    tokens = await getFreshGmailAccessToken(tokens);
    const updatedCiphertext = encryptGmailTokens(tokens);
    await sql`update workspace_gmail_connections set encrypted_tokens = ${updatedCiphertext}, updated_at = now() where workspace_id = ${workspaceId}`;
    const mime = ["To: " + header(to), "Subject: " + header(subject), "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: 8bit", "", message].join("\r\n");
    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/drafts", {
      method: "POST",
      headers: { Authorization: "Bearer " + tokens.access_token, "Content-Type": "application/json" },
      body: JSON.stringify({ message: { raw: base64Url(mime) } }),
      cache: "no-store",
    });
    const result = await response.json() as { id?: string; message?: { id?: string }; error?: { message?: string } };
    if (!response.ok || !result.id) return NextResponse.json({ error: result.error?.message || "Gmail could not save the draft." }, { status: response.status === 401 ? 401 : 502 });
    return NextResponse.json({ ok: true, gmailDraftId: result.id, messageId: result.message?.id || null });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save Gmail draft." }, { status: 503 });
  }
}
