import { Suspense } from "react";
import { AdminRouteContent } from "../route-content";

export default function AdminOrdersPage() {
  return <Suspense fallback={<main className="admin-canvas"><p className="eyebrow">TRUST &amp; VALUE · STORE</p><h1>Loading customer orders.</h1></main>}><AdminRouteContent section="orders" /></Suspense>;
}
