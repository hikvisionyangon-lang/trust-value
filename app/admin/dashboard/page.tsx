import { Suspense } from "react";
import { AdminRouteContent } from "../route-content";

export default function AdminDashboardPage() {
  return <Suspense fallback={<main className="admin-canvas"><p className="eyebrow">TRUST &amp; VALUE · STORE</p><h1>Managing your store — products, members, and orders.</h1></main>}><AdminRouteContent section="dashboard" /></Suspense>;
}
