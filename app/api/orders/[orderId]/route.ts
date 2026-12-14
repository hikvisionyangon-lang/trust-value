import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

export async function DELETE(request: NextRequest, context: { params: Promise<{ orderId: string }> }) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to update your orders." }, { status: 401 });
  if (session.role === "admin") return NextResponse.json({ error: "Administrator accounts cannot manage customer orders." }, { status: 403 });
  const { orderId } = await context.params;
  const result = await db.query("DELETE FROM customer_orders WHERE id = $1 AND user_id = $2 AND status = 'pending' AND created_at > NOW() - INTERVAL '3 minutes'", [orderId, session.userId]);
  if (!result.rowCount) return NextResponse.json({ error: "Orders can only be cancelled within 3 minutes of placing them." }, { status: 409 });
  return new NextResponse(null, { status: 204 });
}
