import { NextRequest, NextResponse } from "next/server";
import { getActiveRequestSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (session?.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });

  const [stats, activity, monthly] = await Promise.all([
    db.query(`SELECT
      (SELECT COUNT(*)::int FROM users) AS registered,
      (SELECT COUNT(*)::int FROM users WHERE created_at >= NOW() - INTERVAL '7 days') AS new_registrations,
      (SELECT COUNT(*)::int FROM users WHERE last_login_at >= NOW() - INTERVAL '7 days') AS recent_logins,
      (SELECT COUNT(*)::int FROM users WHERE last_seen_at >= NOW() - INTERVAL '5 minutes' AND is_banned = FALSE) AS online,
      (SELECT COUNT(*)::int FROM products) AS products,
      (SELECT COUNT(*)::int FROM customer_orders WHERE status <> 'cancelled' AND created_at >= date_trunc('month', NOW())) AS "monthOrders",
      (SELECT COALESCE(SUM(unit_price::numeric * quantity), 0)::numeric(14,0)::text FROM customer_orders WHERE status <> 'cancelled' AND created_at >= date_trunc('month', NOW())) AS "monthAmount"`),
    db.query(`SELECT id, name, username, email, created_at AS "createdAt", last_login_at AS "lastLoginAt",
      CASE WHEN avatar_file IS NOT NULL THEN '/api/profile/avatar?userId=' || id::text ELSE NULL END AS "avatarUrl"
    FROM users ORDER BY created_at DESC LIMIT 6`),
    db.query(`SELECT to_char(months.month_start, 'Mon') AS month,
        (SELECT COUNT(*)::int FROM customer_orders o WHERE o.created_at >= months.month_start AND o.created_at < months.month_start + INTERVAL '1 month' AND o.status <> 'cancelled') AS orders,
        COALESCE((SELECT SUM(o.unit_price::numeric * o.quantity) FROM customer_orders o WHERE o.created_at >= months.month_start AND o.created_at < months.month_start + INTERVAL '1 month' AND o.status <> 'cancelled'), 0)::numeric(14,0)::text AS amount,
        (SELECT COUNT(*)::int FROM users u WHERE u.created_at >= months.month_start AND u.created_at < months.month_start + INTERVAL '1 month') AS members
      FROM generate_series(date_trunc('month', NOW()) - INTERVAL '11 months', date_trunc('month', NOW()), INTERVAL '1 month') AS months(month_start)
      ORDER BY months.month_start`),
  ]);
  return NextResponse.json({ ...stats.rows[0], activity: activity.rows, monthly: monthly.rows });
}
