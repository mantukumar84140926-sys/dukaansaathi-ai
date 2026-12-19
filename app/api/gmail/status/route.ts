import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceId, isSameOrigin } from "@/lib/workspace-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  try {
    const workspaceId = await getWorkspaceId(request);
    if (!workspaceId) return NextResponse.json({ error: "Workspace session is invalid or expired." }, { status: 401 });
    const sql = getSql();
    const rows = await sql`select email, connected_at from workspace_gmail_connections where workspace_id = ${workspaceId} limit 1`;
    return NextResponse.json({ ok: true, connected: Boolean(rows.length), email: rows[0]?.email || null, connectedAt: rows[0]?.connected_at || null });
  } catch {
    return NextResponse.json({ error: "Could not check Gmail connection." }, { status: 503 });
  }
}
