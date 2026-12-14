import { NextRequest, NextResponse } from "next/server";
import { getActiveRequestSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session) return new NextResponse(null, { status: 204 });
  await db.query("UPDATE users SET last_seen_at = NOW() WHERE id = $1", [session.userId]);
  return new NextResponse(null, { status: 204 });
}
