import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

type Context = { params: Promise<{ productId: string }> };
type ProductInput = { title?: string; excerpt?: string; specification?: string; price?: string; category?: string; imageUrl?: string; feedSection?: string };
const categories = ["Accessories", "Battery", "Earphone", "Wifi Router", "CCTV", "Other"];
async function admin(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  return session?.role === "admin" ? session : null;
}
export async function GET(_request: NextRequest, context: Context) {
  const { productId } = await context.params;
  const result = await db.query("SELECT id, title, slug, category, price, image_url AS \"imageUrl\" FROM products WHERE id = $1", [productId]);
  if (!result.rowCount) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  return NextResponse.json(result.rows[0], { headers: { "Cache-Control": "no-store" } });
}
export async function PUT(request: NextRequest, context: Context) {
  if (!await admin(request)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const { productId } = await context.params;
  const input = await request.json() as ProductInput;
  const title = input.title?.trim(); const excerpt = input.excerpt?.trim(); const specification = input.specification?.trim() || ""; const priceInput = input.price?.trim(); const category = input.category?.trim();
  const priceAmount = priceInput ? Number(priceInput) : 0;
  if (!priceInput || !/^\d+$/.test(priceInput) || !Number.isSafeInteger(priceAmount) || priceAmount < 1) return NextResponse.json({ error: "Enter a whole-number price in MMK." }, { status: 400 });
  const price = String(priceAmount);
  const feedSection = ["hot", "latest", "trending"].includes(input.feedSection || "") ? input.feedSection! : "normal";
  if (!title || !excerpt || !category || !categories.includes(category)) return NextResponse.json({ error: "Enter a title, description, and valid product category." }, { status: 400 });
  const result = await db.query("UPDATE products SET title = $1, excerpt = $2, specification = $3, price = $4, category = $5, image_url = $6, feed_section = $7, updated_at = NOW() WHERE id = $8 RETURNING id, title, excerpt, specification, price, category, image_url AS \"imageUrl\", feed_section AS \"feedSection\"", [title, excerpt, specification, price, category, input.imageUrl?.trim() || null, feedSection, productId]);
  if (!result.rowCount) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  return NextResponse.json(result.rows[0]);
}
export async function DELETE(request: NextRequest, context: Context) {
  if (!await admin(request)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const { productId } = await context.params;
  await db.query("DELETE FROM products WHERE id = $1", [productId]);
  return new NextResponse(null, { status: 204 });
}
