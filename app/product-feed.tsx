"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Heart } from "lucide-react";
import AddToOrderButton from "./add-to-order-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMMK } from "@/lib/currency";

type Product = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  price: string;
  category: string;
  feedSection?: "normal" | "hot" | "latest" | "trending";
  imageUrl?: string | null;
  reactionCount: number;
  loved: boolean;
};
type FeedMode = "home" | "all";
const sections = [
  { key: "hot", label: "Most loved", title: "Hot right now" },
  { key: "latest", label: "Just in", title: "Latest arrivals" },
  { key: "trending", label: "Community picks", title: "Trending" },
] as const;

function loginFor(path: string) {
  window.location.assign(`/login?next=${encodeURIComponent(path)}`);
}

const feedLabels: Record<NonNullable<Product["feedSection"]>, string> = {
  normal: "Normal",
  hot: "Hot",
  latest: "Latest",
  trending: "Trending",
};

function ProductCard({ product, isAdmin, feedSection = product.feedSection ?? "latest" }: { product: Product; isAdmin: boolean; feedSection?: NonNullable<Product["feedSection"]> }) {
  const [loved, setLoved] = useState(product.loved);
  const [reactionCount, setReactionCount] = useState(product.reactionCount);
  const [isReacting, setIsReacting] = useState(false);

  async function toggleLove() {
    if (isReacting) return;
    setIsReacting(true);
    try {
      const response = await fetch(`/api/products/${product.id}/like`, { method: "POST" });
      if (response.status === 401) {
        loginFor(`/shop/${product.slug}`);
        return;
      }
      if (response.ok) {
        const result = await response.json() as { loved: boolean; reactionCount: number };
        setLoved(result.loved);
        setReactionCount(result.reactionCount);
      }
    } finally {
      setIsReacting(false);
    }
  }

  return <Card className="product-card">
    <div className="product-image-frame">
      <Link className="product-image-link" href={`/shop/${product.slug}`} aria-label={`View ${product.title}`}>
        <div className="product-image peach" style={product.imageUrl ? { backgroundImage: `url(${product.imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
          <Badge className={`product-badge product-badge-${feedSection}`} variant="secondary">{feedLabels[feedSection]}</Badge>
          {!product.imageUrl && <div className="product-placeholder" aria-hidden="true">Trust &amp; Value</div>}
        </div>
      </Link>
    </div>
    <div className="product-meta">
      <Link className="product-title" href={`/shop/${product.slug}`}><h3>{product.title}</h3><p>{product.category}</p></Link>
      <strong>{formatMMK(product.price)}</strong>
    </div>
    <div className="product-reactions">
      <Button className={`reaction-button${loved ? " is-loved" : ""}`} variant="outline" size="icon" disabled={isReacting} onClick={() => void toggleLove()} aria-label={`${loved ? "Remove reaction from" : "React to"} ${product.title}`} aria-pressed={loved}><Heart size={17} fill={loved ? "currentColor" : "none"} /></Button>
      <span><strong>{reactionCount}</strong> {reactionCount === 1 ? "reaction" : "reactions"}</span>
      {!isAdmin && <AddToOrderButton productId={product.id} title={product.title} variant="compact" />}
    </div>
  </Card>;
}

export default function ProductFeed({ mode = "home", search = "" }: { mode?: FeedMode; search?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Record<string, Product[]>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (mode === "all") {
          const response = await fetch(`/api/products?sort=all&limit=100&q=${encodeURIComponent(search)}`, { cache: "no-store" });
          if (response.ok && active) { setIsAdmin(response.headers.get("X-User-Role") === "admin"); setProducts(await response.json() as Product[]); }
          return;
        }
        const results = await Promise.all(sections.map(async (section) => {
          const response = await fetch(`/api/products?sort=${section.key}&limit=4`, { cache: "no-store" });
          return [section.key, response.ok ? await response.json() as Product[] : [], response.headers.get("X-User-Role")] as const;
        }));
        if (active) { setIsAdmin(results.some(([, , role]) => role === "admin")); setCollections(Object.fromEntries(results.map(([key, items]) => [key, items]))); }
      } catch {
        if (active && mode === "home") setCollections({});
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [mode, search]);

  if (isLoading) return <div className="product-grid product-loading-grid" aria-label="Loading products">{Array.from({ length: mode === "all" ? 8 : 4 }, (_, index) => <div className="product-skeleton" key={index}><Skeleton className="product-skeleton-image" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div>)}</div>;

  if (mode === "all") return products.length
    ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} isAdmin={isAdmin} />)}</div>
    : <p className="empty-products">No products have been published yet.</p>;

  return <div className="home-product-sections">
    {sections.map((section) => {
      const items = collections[section.key] || [];
      if (!items.length) return null;
      return <section className="home-product-section" key={section.key}>
        <div className="section-heading"><div><p className="eyebrow">{section.label}</p><h2>{section.title}</h2></div><Link className="line-link" href="/shop">Shop all <ArrowRight size={15} /></Link></div>
        <div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} isAdmin={isAdmin} feedSection={section.key} />)}</div>
      </section>;
    })}
    {!Object.values(collections).some((items) => items.length) && <p className="empty-products">New products are on their way.</p>}
  </div>;
}
