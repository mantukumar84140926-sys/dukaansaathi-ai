import { createHash, randomBytes } from "node:crypto";
import { getSql } from "@/lib/db";

export function createWorkspaceToken() { return randomBytes(32).toString("base64url"); }
export function hashWorkspaceToken(token: string) { return createHash("sha256").update(token).digest("hex"); }

export async function getWorkspaceId(request: Request): Promise<string | null> {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  const sql = getSql();
  const tokenHash = hashWorkspaceToken(token);
  const rows = await sql`select workspace_id from workspace_sessions where token_hash = ${tokenHash} and expires_at > now() limit 1`;
  return typeof rows[0]?.workspace_id === "string" ? rows[0].workspace_id : null;
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}
