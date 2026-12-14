import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

const statuses = ["pending", "confirmed", "completed", "cancelled"] as const;
type OrderStatus = typeof statuses[number];

export async function PATCH(request: NextRequest, context: { params: Promise<{ orderId: string }> }) {
  const session = await getActiveRequestSession(request);
  if (!session || session.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const body = await request.json() as { status?: string };
  if (!body.status || !statuses.includes(body.status as OrderStatus)) return NextResponse.json({ error: "Choose a valid order status." }, { status: 400 });
  const { orderId } = await context.params;
  const result = await db.query("UPDATE customer_orders SET status = $1, updated_at = NOW(), user_seen_at = NULL WHERE id = $2 RETURNING id, status", [body.status, orderId]);
  if (!result.rowCount) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  return NextResponse.json(result.rows[0]);
}
