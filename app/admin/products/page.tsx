import { Suspense } from "react";
import { AdminRouteContent } from "../route-content";

export default function AdminProductsPage() {
  return <Suspense fallback={<main className="admin-canvas"><p className="eyebrow">TRUST &amp; VALUE · STORE</p><h1>Managing your product catalogue.</h1></main>}><AdminRouteContent section="products" /></Suspense>;
}
