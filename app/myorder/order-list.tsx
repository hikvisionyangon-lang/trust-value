"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, PackageCheck, Trash2 } from "lucide-react";
import { formatMMK } from "@/lib/currency";

type Order = { id: string; quantity: number; unitPrice: string; paymentMethod: string; status: "pending" | "confirmed" | "completed" | "cancelled"; createdAt: string; title: string; slug: string; category: string; imageUrl: string | null };
const labels: Record<Order["status"], string> = { pending: "Waiting for store", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" };

export default function OrderList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now());
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/orders", { cache: "no-store" });
      if (response.ok) setOrders(await response.json() as Order[]);
      else setMessage("Your orders could not be loaded.");
    } catch { setMessage("Your orders could not be loaded."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);

  async function remove(order: Order) {
    const response = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
    if (!response.ok) { const result = await response.json().catch(() => ({})) as { error?: string }; setMessage(result.error || "This item could not be removed."); return; }
    setOrders((current) => current.filter((item) => item.id !== order.id));
  }

  if (loading) return <div className="orders-loading">Loading your orders…</div>;
  if (message && !orders.length) return <div className="orders-empty"><p>{message}</p></div>;
  if (!orders.length) return <div className="orders-empty"><span><PackageCheck size={23} /></span><h2>Your next favourite is out there.</h2><p>Items you add from the shop will show up here.</p><Link href="/shop">Explore the shop <ArrowRight size={15} /></Link></div>;

  return <section className="customer-orders-list" aria-label="Your orders">
    {message && <p className="order-feedback" role="alert">{message}</p>}
    {orders.map((order) => <article className="customer-order-card" key={order.id}>
      <Link className="customer-order-image" href={`/shop/${order.slug}`} style={order.imageUrl ? { backgroundImage: `url(${order.imageUrl})` } : undefined} aria-label={`View ${order.title}`} />
      <div className="customer-order-info"><span className={`order-status status-${order.status}`}>{labels[order.status]}</span><Link href={`/shop/${order.slug}`}><h2>{order.title}</h2></Link><p>{order.category} · Qty {order.quantity} · {order.paymentMethod?.replace("_", " ").toUpperCase()}</p><time>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(order.createdAt))}</time></div>
      <div className="customer-order-total"><strong>{formatMMK(String(Number(order.unitPrice) * order.quantity))}</strong>{order.status === "pending" && (now - new Date(order.createdAt).getTime() < 180000 ? <><button type="button" onClick={() => void remove(order)} aria-label={`Cancel ${order.title}`}><Trash2 size={15} />Cancel</button><small>Cancel in {Math.ceil((180000 - (now - new Date(order.createdAt).getTime())) / 1000)}s</small></> : <small>Cancellation window ended</small>)}</div>
    </article>)}
  </section>;
}
