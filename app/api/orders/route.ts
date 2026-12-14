import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

function databaseFailure(error: unknown) {
  const code = (error as { code?: string })?.code;
  console.error("Order database operation failed:", code || "unknown database error");
  if (code === "42703" || code === "42P01") return NextResponse.json({ error: "The order database schema needs an update. Run npm run db:setup against the development Neon branch, then try again." }, { status: 503 });
  if (code === "23505") return NextResponse.json({ error: "The order database needs its latest setup. Run npm run db:setup against the development Neon branch, then try again." }, { status: 503 });
  if (code === "23503") return NextResponse.json({ error: "Your account or product is no longer available in this database. Refresh the page and try again." }, { status: 409 });
  if (["ECONNREFUSED", "ENOTFOUND", "28P01", "08006", "ECONNRESET"].includes(code || "")) return NextResponse.json({ error: "The database connection failed. Check that DATABASE_URL points to the intended Neon branch." }, { status: 503 });
  return NextResponse.json({ error: "The order database could not be reached. Please try again or contact the store." }, { status: 503 });
}

export async function GET(request: NextRequest) {
  try {
    const session = await getActiveRequestSession(request);
    if (!session) return NextResponse.json({ error: "Please log in to view your orders." }, { status: 401 });
    if (session.role === "admin") return NextResponse.json({ error: "Administrator accounts cannot place or manage customer orders." }, { status: 403 });
    await db.query("UPDATE customer_orders SET user_seen_at = NOW() WHERE user_id = $1 AND user_seen_at IS NULL", [session.userId]);
    const result = await db.query(
      `SELECT o.id, o.quantity, o.unit_price AS "unitPrice", o.payment_method AS "paymentMethod", o.status, o.created_at AS "createdAt",
         p.id AS "productId", p.title, p.slug, p.category, p.image_url AS "imageUrl"
       FROM customer_orders o JOIN products p ON p.id = o.product_id
       WHERE o.user_id = $1 ORDER BY o.created_at DESC`,
      [session.userId],
    );
    return NextResponse.json(result.rows, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return databaseFailure(error); }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getActiveRequestSession(request);
    if (!session) return NextResponse.json({ error: "Please log in before adding this item to your orders." }, { status: 401 });
    if (session.role === "admin") return NextResponse.json({ error: "Administrator accounts cannot place customer orders." }, { status: 403 });
    const body = await request.json() as { productId?: string; quantity?: number; paymentMethod?: string };
    if (!body.productId || !/^[0-9a-f-]{36}$/i.test(body.productId)) return NextResponse.json({ error: "Choose a valid product." }, { status: 400 });
    const quantity = Number(body.quantity);
    const methods = ["kbz_pay", "aya_pay", "yoma_pay"];
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return NextResponse.json({ error: "Choose a quantity from 1 to 99." }, { status: 400 });
    if (!methods.includes(body.paymentMethod || "")) return NextResponse.json({ error: "Choose a payment method." }, { status: 400 });
    const result = await db.query(
      `INSERT INTO customer_orders (user_id, product_id, unit_price, quantity, payment_method, user_seen_at)
       SELECT $1, p.id, p.price, $3, $4, NULL FROM products p WHERE p.id = $2
       RETURNING id, quantity, status`,
      [session.userId, body.productId, quantity, body.paymentMethod],
    );
    if (!result.rowCount) return NextResponse.json({ error: "This product is no longer available." }, { status: 404 });
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) { return databaseFailure(error); }
}
