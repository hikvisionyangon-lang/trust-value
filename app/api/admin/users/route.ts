import { NextRequest, NextResponse } from "next/server";
import { getActiveRequestSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (session?.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const result = await db.query(`SELECT id, name, username, email, role, is_banned AS "isBanned",
      created_at AS "createdAt", last_login_at AS "lastLoginAt", last_seen_at AS "lastSeenAt",
      COALESCE(last_seen_at >= NOW() - INTERVAL '5 minutes' AND is_banned = FALSE, FALSE) AS online,
      CASE WHEN avatar_file IS NOT NULL THEN '/api/profile/avatar?userId=' || id::text ELSE NULL END AS "avatarUrl"
    FROM users ORDER BY created_at DESC`);
  return NextResponse.json(result.rows);
}
