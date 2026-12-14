import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import StoreHeader from "../store-header";
import OrderForm from "./order-form";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";

async function OrderAccess({ searchParams }: { searchParams: Promise<{ productId?: string | string[] }> }) {
  await connection();
  const [cookieStore, params] = await Promise.all([cookies(), searchParams]);
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  const productId = typeof params.productId === "string" ? params.productId : "";
  if (!session) {
    const orderPath = productId ? `/order?productId=${encodeURIComponent(productId)}` : "/order";
    redirect(`/login?next=${encodeURIComponent(orderPath)}`);
  }
  if (session.role === "admin") redirect("/admin/orders");
  return <OrderForm />;
}

export default function OrderPage({ searchParams }: PageProps<"/order">) {
  return <main className="content-page"><StoreHeader /><Suspense fallback={<section className="order-loading"><span className="loading-spinner" /><strong>Getting your checkout ready</strong><div className="order-loading-card"><i /><i /><i /></div></section>}><OrderAccess searchParams={searchParams} /></Suspense></main>;
}
