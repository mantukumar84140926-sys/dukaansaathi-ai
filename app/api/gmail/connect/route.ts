import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getSql } from "@/lib/db";
import { getWorkspaceId, isSameOrigin } from "@/lib/workspace-auth";
import { gmailOAuthConfigured, hashOAuthState } from "@/lib/gmail-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Cloud database is not configured." }, { status: 503 });
  if (!gmailOAuthConfigured()) return NextResponse.json({ error: "Gmail integration needs GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI and GOOGLE_TOKEN_ENCRYPTION_KEY in Vercel." }, { status: 503 });
  try {
    const workspaceId = await getWorkspaceId(request);
    if (!workspaceId) return NextResponse.json({ error: "Workspace session is invalid or expired." }, { status: 401 });
    const state = randomBytes(32).toString("base64url");
    const sql = getSql();
    await sql`insert into gmail_oauth_states (state_hash, workspace_id, expires_at) values (${hashOAuthState(state)}, ${workspaceId}, now() + interval '10 minutes')`;
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      redirect_uri: process.env.GOOGLE_REDIRECT_URI || "",
      response_type: "code",
      scope: "https://www.googleapis.com/auth/gmail.compose https://www.googleapis.com/auth/userinfo.email",
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
    });
    return NextResponse.json({ ok: true, url: "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString() });
  } catch {
    return NextResponse.json({ error: "Could not start secure Gmail connection." }, { status: 503 });
  }
}
