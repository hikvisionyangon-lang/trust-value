import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";
export async function GET(request: NextRequest, context: { params: Promise<{ productId: string }> }) {
  const session = await getActiveRequestSession(request);
  const { productId } = await context.params;
  const result = await db.query(
    `SELECT COUNT(*)::int AS "reactionCount",
       EXISTS (SELECT 1 FROM product_likes WHERE product_id = $1 AND user_id = $2) AS loved
     FROM product_likes WHERE product_id = $1`,
    [productId, session?.userId ?? null],
  );
  return NextResponse.json(result.rows[0] ?? { reactionCount: 0, loved: false }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: NextRequest, context: { params: Promise<{ productId: string }> }) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to love this product." }, { status: 401 });

  const { productId } = await context.params;
  const existing = await db.query("SELECT 1 FROM product_likes WHERE product_id = $1 AND user_id = $2", [productId, session.userId]);
  const loved = !existing.rowCount;

  if (existing.rowCount) {
    await db.query("DELETE FROM product_likes WHERE product_id = $1 AND user_id = $2", [productId, session.userId]);
  } else {
    await db.query("INSERT INTO product_likes (product_id, user_id) VALUES ($1, $2)", [productId, session.userId]);
  }

  const count = await db.query<{ reactionCount: number }>(
    "SELECT COUNT(*)::int AS \"reactionCount\" FROM product_likes WHERE product_id = $1",
    [productId],
  );
  return NextResponse.json({ loved, reactionCount: count.rows[0]?.reactionCount ?? 0 });
}
