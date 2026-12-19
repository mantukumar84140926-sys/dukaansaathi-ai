import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { ok: false, configured: false, error: "Database is not configured." },
      { status: 503 },
    );
  }

  try {
    const sql = getSql();
    await sql`select 1 as connected`;
    return NextResponse.json({ ok: true, configured: true });
  } catch {
    return NextResponse.json(
      { ok: false, configured: true, error: "Database connection failed." },
      { status: 503 },
    );
  }
}
