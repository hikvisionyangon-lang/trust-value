import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to view account status." }, { status: 401 });

  const result = session.role === "admin"
    ? await db.query(
      `SELECT COUNT(*)::int AS "unreadMessages", 0::int AS "unreadOrders"
       FROM chat_messages m JOIN users sender ON sender.id = m.sender_id
       WHERE sender.role = 'user' AND m.read_at IS NULL`,
    )
    : await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM chat_messages m JOIN users sender ON sender.id = m.sender_id WHERE m.user_id = $1 AND sender.role = 'admin' AND m.read_at IS NULL) AS "unreadMessages",
         (SELECT COUNT(*)::int FROM customer_orders WHERE user_id = $1 AND user_seen_at IS NULL AND status <> 'cancelled') AS "unreadOrders"`,
      [session.userId],
    );

  return NextResponse.json(result.rows[0] ?? { unreadMessages: 0, unreadOrders: 0 }, { headers: { "Cache-Control": "no-store" } });
}
