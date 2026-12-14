import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import StoreHeader from "../store-header";
import OrderList from "./order-list";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";

async function MyOrderContent() {
  await connection();
  const cookieStore = await cookies();
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (session?.role === "admin") redirect("/admin/orders");
  return <><section className="content-heading"><p className="eyebrow">Your account</p><h1>My orders</h1><p>Keep track of the products you’ve added and your order status.</p></section>{session ? <OrderList /> : <div className="empty-state"><p>Log in to view your orders.</p><Link className="primary-button" href="/login?next=%2Fmyorder">Log in</Link></div>}</>;
}

export default function MyOrderPage() {
  return <main className="content-page"><StoreHeader /><Suspense fallback={<section className="content-heading"><p className="eyebrow">Your account</p><h1>My orders</h1><p>Loading your account…</p></section>}><MyOrderContent /></Suspense></main>;
}
