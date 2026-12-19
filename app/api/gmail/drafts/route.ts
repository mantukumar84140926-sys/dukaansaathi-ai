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
    if (body.approved !== true) return NextResponse.json({ error: "Approve the draft in LeadHunt before saving it to Gmail." }, { status: 403 });
    const to = typeof body.to === "string" ? body.to.trim() : "";
    const subject = typeof body.subject === "string" ? body.subject.trim().slice(0, 160) : "";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !subject || !message) return NextResponse.json({ error: "A valid recipient, subject and message are required." }, { status: 400 });
    const sql = getSql();
    const rows = await sql`select encrypted_tokens from workspace_gmail_connections where workspace_id = ${workspaceId} limit 1`;
    if (!rows.length) return NextResponse.json({ error: "Connect Gmail before saving drafts." }, { status: 409 });
    let tokens = decryptGmailTokens(String(rows[0].encrypted_tokens));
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
