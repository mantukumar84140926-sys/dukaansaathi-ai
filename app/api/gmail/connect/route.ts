import { NextResponse } from "next/server";
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { getSql } from "@/lib/db";
import { getWorkspaceId, isSameOrigin } from "@/lib/workspace-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const scopes = ["openid", "email", "https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/gmail.readonly"];

function config() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const encryptionKey = process.env.GMAIL_TOKEN_ENCRYPTION_KEY;
  if (!clientId || !clientSecret || !encryptionKey) return null;
  let key: Buffer;
  try { key = Buffer.from(encryptionKey, "base64"); } catch { return null; }
  if (key.length !== 32) return null;
  return { clientId, clientSecret, key };
}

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

function encryptTokens(value: unknown, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return JSON.stringify({ version: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: encrypted.toString("base64") });
}

function baseUrl(request: Request) {
  return (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, "");
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if ("response" in auth) return auth.response;
  try {
    const sql = getSql();
    const rows = await sql`select email, scope, connected_at from workspace_gmail_connections where workspace_id = ${auth.workspaceId} limit 1`;
    const row = rows[0];
    return NextResponse.json({ ok: true, connected: !!row, email: row?.email || null, scope: row?.scope || null, connectedAt: row?.connected_at || null });
  } catch {
    return NextResponse.json({ error: "Could not read Gmail connection status." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if ("response" in auth) return auth.response;
  const settings = config();
  if (!settings) return NextResponse.json({ error: "Gmail connection needs GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and a base64 32-byte GMAIL_TOKEN_ENCRYPTION_KEY in the LeadHut AI hosting environment." }, { status: 503 });
  try {
    const state = randomBytes(32).toString("base64url");
    const stateHash = createHash("sha256").update(state).digest("hex");
    const sql = getSql();
    await sql`delete from gmail_oauth_states where expires_at < now()`;
    await sql`insert into gmail_oauth_states (state_hash, workspace_id, expires_at) values (${stateHash}, ${auth.workspaceId}, now() + interval '10 minutes')`;
    const redirectUri = baseUrl(request) + "/api/gmail/callback";
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", settings.clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", scopes.join(" "));
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent");
    url.searchParams.set("include_granted_scopes", "true");
    url.searchParams.set("state", state);
    return NextResponse.json({ ok: true, authorizationUrl: url.toString() });
  } catch {
    return NextResponse.json({ error: "Could not start Google authorization." }, { status: 503 });
  }
}

export async function completeGoogleOAuth(request: Request) {
  const settings = config();
  const target = baseUrl(request) + "/dashboard";
  const redirect = (result: string) => NextResponse.redirect(target + "?gmail=" + encodeURIComponent(result));
  if (!settings) return redirect("configuration_missing");
  const incoming = new URL(request.url);
  const code = incoming.searchParams.get("code");
  const state = incoming.searchParams.get("state");
  if (!code || !state || state.length > 200) return redirect("invalid_callback");
  try {
    const stateHash = createHash("sha256").update(state).digest("hex");
    const sql = getSql();
    const stateRows = await sql`delete from gmail_oauth_states where state_hash = ${stateHash} and expires_at > now() returning workspace_id`;
    if (!stateRows.length) return redirect("state_expired");
    const redirectUri = baseUrl(request) + "/api/gmail/callback";
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: settings.clientId, client_secret: settings.clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
      signal: AbortSignal.timeout(15000),
    });
    const tokens = await tokenResponse.json() as { access_token?: string; refresh_token?: string; scope?: string; expires_in?: number; token_type?: string };
    if (!tokenResponse.ok || !tokens.access_token || !tokens.refresh_token) return redirect("token_exchange_failed");
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: "Bearer " + tokens.access_token }, signal: AbortSignal.timeout(10000) });
    const profile = await profileResponse.json() as { email?: string; verified_email?: boolean };
    if (!profileResponse.ok || !profile.email || profile.verified_email !== true) return redirect("profile_lookup_failed");
    const encrypted = encryptTokens({ ...tokens, obtained_at: Date.now() }, settings.key);
    await sql`insert into workspace_gmail_connections (workspace_id, email, encrypted_tokens, scope, connected_at, updated_at) values (${stateRows[0].workspace_id}, ${profile.email}, ${encrypted}, ${tokens.scope || scopes.join(" ")}, now(), now()) on conflict (workspace_id) do update set email=excluded.email, encrypted_tokens=excluded.encrypted_tokens, scope=excluded.scope, connected_at=now(), updated_at=now()`;
    return redirect("connected");
  } catch {
    return redirect("connection_failed");
  }
}
