import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

type ProductInput = { title?: string; excerpt?: string; specification?: string; price?: string; category?: string; imageUrl?: string; feedSection?: string };
const toSlug = (title: string) => title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const categories = ["Accessories", "Battery", "Earphone", "Wifi Router", "CCTV", "Other"];
export async function GET(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  const sort = request.nextUrl.searchParams.get("sort") || "latest";
  const limitParam = request.nextUrl.searchParams.get("limit");
  const requestedLimit = limitParam ? Number(limitParam) : 100;
  const limit = Number.isInteger(requestedLimit) ? Math.max(1, Math.min(100, requestedLimit)) : 100;
  const section = sort === "hot" || sort === "latest" || sort === "trending" ? sort : null;
  const search = request.nextUrl.searchParams.get("q")?.trim() || null;
  const result = await db.query(
    `SELECT p.id, p.title, p.slug, p.excerpt, p.specification, p.price, p.category, p.image_url AS "imageUrl", p.feed_section AS "feedSection", p.created_at AS "createdAt",
       (SELECT COUNT(*)::int FROM product_likes l WHERE l.product_id = p.id) AS "reactionCount",
       EXISTS (SELECT 1 FROM product_likes l WHERE l.product_id = p.id AND l.user_id = $3) AS "loved"
     FROM products p WHERE ($2::text IS NULL OR ($2 = 'latest' AND p.feed_section IN ('latest', 'normal')) OR p.feed_section = $2)
       AND ($4::text IS NULL OR p.title ILIKE '%' || $4 || '%' OR p.category ILIKE '%' || $4 || '%' OR p.excerpt ILIKE '%' || $4 || '%' OR p.specification ILIKE '%' || $4 || '%')
     ORDER BY p.created_at DESC LIMIT $1`,
    [limit, section, session?.userId ?? null, search],
  );
  return NextResponse.json(result.rows, { headers: { "Cache-Control": "no-store, max-age=0", "X-User-Role": session?.role ?? "guest" } });
}
export async function POST(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session || session.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const input = await request.json() as ProductInput;
  const title = input.title?.trim(); const excerpt = input.excerpt?.trim(); const specification = input.specification?.trim() || ""; const priceInput = input.price?.trim(); const category = input.category?.trim();
  const priceAmount = priceInput ? Number(priceInput) : 0;
  if (!priceInput || !/^\d+$/.test(priceInput) || !Number.isSafeInteger(priceAmount) || priceAmount < 1) return NextResponse.json({ error: "Enter a whole-number price in MMK." }, { status: 400 });
  const price = String(priceAmount);
  const feedSection = ["hot", "latest", "trending"].includes(input.feedSection || "") ? input.feedSection! : "normal";
  if (!title || !excerpt || !category || !categories.includes(category)) return NextResponse.json({ error: "Enter a title, description, and valid product category." }, { status: 400 });
  try {
    const result = await db.query("INSERT INTO products (title, slug, excerpt, specification, price, category, image_url, feed_section, author_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id, title, slug, excerpt, specification, price, category, image_url AS \"imageUrl\", feed_section AS \"feedSection\"", [title, `${toSlug(title)}-${randomUUID().slice(0, 8)}`, excerpt, specification, price, category, input.imageUrl?.trim() || null, feedSection, session.userId]);
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("Product publishing failed:", error);
    return NextResponse.json({ error: "Unable to publish this product." }, { status: 500 });
  }
}
