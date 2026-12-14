import { NextRequest, NextResponse } from "next/server";
import { getActiveRequestSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const session = await getActiveRequestSession(request);
  if (session?.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const { userId } = await context.params;
  const { isBanned } = await request.json() as { isBanned?: boolean };
  if (typeof isBanned !== "boolean") return NextResponse.json({ error: "Choose a valid account status." }, { status: 400 });
  if (userId === session.userId) return NextResponse.json({ error: "You cannot ban your own account." }, { status: 400 });
  const target = await db.query<{ role: "user" | "admin" }>("SELECT role FROM users WHERE id = $1", [userId]);
  if (!target.rowCount) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (target.rows[0].role === "admin") return NextResponse.json({ error: "Admin accounts cannot be banned here." }, { status: 403 });
  await db.query("UPDATE users SET is_banned = $1 WHERE id = $2", [isBanned, userId]);
  return NextResponse.json({ success: true, isBanned });
}
