import { Suspense } from "react";
import { AdminRouteContent } from "../route-content";

export default function AdminMemberPage() {
  return <Suspense fallback={<main className="admin-canvas"><p className="eyebrow">TRUST &amp; VALUE · STORE</p><h1>Managing members and their accounts.</h1></main>}><AdminRouteContent section="member" /></Suspense>;
}
