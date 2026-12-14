import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session || session.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const result = await db.query(
    `SELECT o.id, o.quantity, o.unit_price AS "unitPrice", o.payment_method AS "paymentMethod", o.status, o.created_at AS "createdAt", o.updated_at AS "updatedAt",
       p.title, p.slug, p.category, p.image_url AS "imageUrl", u.id AS "userId", u.name AS "customerName", u.email AS "customerEmail"
     FROM customer_orders o JOIN products p ON p.id = o.product_id JOIN users u ON u.id = o.user_id
     ORDER BY CASE WHEN o.status = 'pending' THEN 0 ELSE 1 END, o.created_at DESC`,
  );
  return NextResponse.json(result.rows, { headers: { "Cache-Control": "no-store" } });
}
