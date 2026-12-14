import ProductFeed from "../product-feed";
import StoreHeader from "../store-header";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const instant = false;

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const { q } = await searchParams;
  return <main className="shop-page">
    <StoreHeader searchValue={typeof q === "string" ? q : ""} />
    <div className="shop-back-home"><Link className="navigation-button-link" href="/"><ArrowLeft size={16} />Back to home</Link></div>
    <section className="shop-heading"><p className="eyebrow">The collection</p><h1>Shop all <em>products.</em></h1><p>Explore every product and find your next favourite accessory.</p></section>
    <ProductFeed mode="all" search={typeof q === "string" ? q : ""} />
  </main>;
}
