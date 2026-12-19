import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { encryptGmailTokens, gmailOAuthConfigured, hashOAuthState } from "@/lib/gmail-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function dashboardRedirect(request: Request, result: string) {
  const url = new URL("/dashboard", request.url);
  url.searchParams.set("gmail", result);
  return NextResponse.redirect(url);
}
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  if (url.searchParams.get("error")) return dashboardRedirect(request, "cancelled");
  if (!code || !/^[A-Za-z0-9_-]{30,100}$/.test(state)) return dashboardRedirect(request, "error");
  if (!gmailOAuthConfigured() || !process.env.DATABASE_URL) return dashboardRedirect(request, "not-configured");
  try {
    const sql = getSql();
    const states = await sql`delete from gmail_oauth_states where state_hash = ${hashOAuthState(state)} and expires_at > now() returning workspace_id`;
    const workspaceId = states[0]?.workspace_id;
    if (typeof workspaceId !== "string") return dashboardRedirect(request, "invalid-state");
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
        redirect_uri: process.env.GOOGLE_REDIRECT_URI || "",
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    const tokenData = await tokenResponse.json() as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string };
    if (!tokenResponse.ok || !tokenData.access_token) return dashboardRedirect(request, "token-error");
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: "Bearer " + tokenData.access_token },
      cache: "no-store",
    });
    const profile = await profileResponse.json() as { email?: string; verified_email?: boolean };
    if (!profileResponse.ok || !profile.email || profile.verified_email === false) return dashboardRedirect(request, "profile-error");
    const previous = await sql`select encrypted_tokens from workspace_gmail_connections where workspace_id = ${workspaceId} limit 1`;
    let refreshToken = tokenData.refresh_token;
    if (!refreshToken && previous[0]?.encrypted_tokens) {
      // Existing refresh credentials are preserved only when Google omits a replacement during re-consent.
      const { decryptGmailTokens } = await import("@/lib/gmail-oauth");
      refreshToken = decryptGmailTokens(String(previous[0].encrypted_tokens)).refresh_token;
    }
    if (!refreshToken) return dashboardRedirect(request, "refresh-token-missing");
    const encryptedTokens = encryptGmailTokens({
      access_token: tokenData.access_token,
      refresh_token: refreshToken,
      expires_at: Date.now() + (tokenData.expires_in || 3600) * 1000,
      scope: tokenData.scope,
    });
    await sql`insert into workspace_gmail_connections (workspace_id, email, encrypted_tokens, scope)
      values (${workspaceId}, ${profile.email.toLowerCase()}, ${encryptedTokens}, ${tokenData.scope || "https://www.googleapis.com/auth/gmail.compose"})
      on conflict (workspace_id) do update set email = excluded.email, encrypted_tokens = excluded.encrypted_tokens, scope = excluded.scope, connected_at = now(), updated_at = now()`;
    return dashboardRedirect(request, "connected");
  } catch {
    return dashboardRedirect(request, "error");
  }
}
