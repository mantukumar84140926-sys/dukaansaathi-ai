import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getWorkspaceId, isSameOrigin } from "@/lib/workspace-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  try {
    const workspaceId = await getWorkspaceId(request);
    if (!workspaceId) return NextResponse.json({ error: "Workspace session is invalid or expired." }, { status: 401 });
    const sql = getSql();
    await sql`delete from workspace_gmail_connections where workspace_id = ${workspaceId}`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not disconnect Gmail." }, { status: 503 });
  }
}
