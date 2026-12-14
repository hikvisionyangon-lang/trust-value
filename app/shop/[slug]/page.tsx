import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatMMK } from "@/lib/currency";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";
import StoreHeader from "../../store-header";
import ProductDiscussion from "./product-discussion";
import ProductActions from "./product-actions";

type Product = { id: string; title: string; slug: string; excerpt: string; specification: string; price: string; category: string; imageUrl: string | null; createdAt: Date; reactionCount: number; loved: boolean };

async function ProductDetail({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const [{ slug }, cookieStore] = await Promise.all([params, cookies()]);
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  const result = await db.query<Product>(
    `SELECT p.id, p.title, p.slug, p.excerpt, p.specification, p.price, p.category, p.image_url AS "imageUrl", p.created_at AS "createdAt",
       (SELECT COUNT(*)::int FROM product_likes l WHERE l.product_id = p.id) AS "reactionCount",
       EXISTS (SELECT 1 FROM product_likes l WHERE l.product_id = p.id AND l.user_id = $2) AS loved
     FROM products p WHERE p.slug = $1 LIMIT 1`,
    [slug, session?.userId ?? null],
  );
  const product = result.rows[0];
  if (!product) notFound();

  return <main className="product-detail-page">
    <StoreHeader />
    <div className="product-detail-back"><Link className="navigation-button-link" href="/"><ArrowLeft size={16} />Back to home</Link></div>
    <article className="product-detail">
      <div className="product-detail-image" style={product.imageUrl ? { backgroundImage: `url(${product.imageUrl})` } : undefined}>
        {!product.imageUrl && <div className="product-placeholder" aria-hidden="true">Trust &amp; Value</div>}
      </div>
      <div className="product-detail-copy"><p className="eyebrow">{product.category}</p><h1>{product.title}</h1><p className="product-price">{formatMMK(product.price)}</p><p className="product-description">{product.excerpt}</p><p className="product-date">Added {new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(product.createdAt))}</p><ProductActions productId={product.id} title={product.title} reactionCount={product.reactionCount} loved={product.loved} isAdmin={session?.role === "admin"} /></div>
    </article>
    <section className="product-information"><section className="product-specification"><h2>Specification</h2><p>{product.specification || "Specifications have not been added for this product yet."}</p></section><ProductDiscussion productId={product.id} slug={product.slug} /></section>
  </main>;
}

export default function ProductDetailPage({ params }: PageProps<"/shop/[slug]">) {
  return <Suspense fallback={<main className="product-detail-page"><StoreHeader /><div className="product-detail-loading">Loading product details…</div></main>}><ProductDetail params={params} /></Suspense>;
}
