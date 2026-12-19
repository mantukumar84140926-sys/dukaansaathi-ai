import { NextResponse } from "next/server";
import { createWorkspaceToken, hashWorkspaceToken, isSameOrigin } from "@/lib/workspace-auth";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Cloud storage is not configured." }, { status: 503 });
  try {
    const token = createWorkspaceToken();
    const tokenHash = hashWorkspaceToken(token);
    const sql = getSql();
    const rows = await sql`with new_workspace as (insert into workspaces (name) values ('My LeadHunt workspace') returning id) insert into workspace_sessions (workspace_id, token_hash, expires_at) select id, ${tokenHash}, now() + interval '180 days' from new_workspace returning workspace_id`;
    const workspaceId = rows[0]?.workspace_id;
    if (typeof workspaceId !== "string") throw new Error("Workspace creation failed.");
    return NextResponse.json({ ok: true, workspaceId, token, expiresInDays: 180 }, { status: 201 });
  } catch { return NextResponse.json({ error: "Could not create a secure workspace. Please try again." }, { status: 500 }); }
}
