import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to change your password." }, { status: 401 });
  const { currentPassword, newPassword } = await request.json() as { currentPassword?: string; newPassword?: string };
  if (!currentPassword || !newPassword || newPassword.length < 8) return NextResponse.json({ error: "Enter your current password and a new password with at least 8 characters." }, { status: 400 });
  const result = await db.query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [session.userId]);
  if (!result.rows[0] || !(await bcrypt.compare(currentPassword, result.rows[0].password_hash))) return NextResponse.json({ error: "Your current password is incorrect." }, { status: 400 });
  await db.query("UPDATE users SET password_hash = $1 WHERE id = $2", [await bcrypt.hash(newPassword, 12), session.userId]);
  return NextResponse.json({ success: true });
}
