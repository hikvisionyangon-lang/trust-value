"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, PackageCheck, RefreshCw } from "lucide-react";
import Link from "next/link";
import { formatMMK } from "@/lib/currency";

type CustomerOrder = { id: string; quantity: number; unitPrice: string; paymentMethod: string; status: "pending" | "confirmed" | "completed" | "cancelled"; createdAt: string; title: string; slug: string; category: string; imageUrl: string | null; userId: string; customerName: string; customerEmail: string };
const statuses: CustomerOrder["status"][] = ["pending", "confirmed", "completed", "cancelled"];
const labels: Record<CustomerOrder["status"], string> = { pending: "Pending", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" };

export default function AdminOrderManager() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!response.ok) { setMessage("Customer orders could not be loaded."); return; }
      setOrders(await response.json() as CustomerOrder[]);
    } catch { setMessage("Customer orders could not be loaded."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function update(order: CustomerOrder, status: CustomerOrder["status"]) {
    setMessage("");
    const response = await fetch(`/api/admin/orders/${order.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const result = await response.json().catch(() => ({})) as { error?: string; status?: CustomerOrder["status"] };
    if (!response.ok) { setMessage(result.error || "Order status could not be changed."); return; }
    setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status: result.status || status } : item));
  }

  return <section className="admin-orders-panel"><header className="admin-orders-heading"><div><span className="admin-order-icon"><PackageCheck size={18} /></span><div><h2>Customer orders</h2><p>{orders.length} {orders.length === 1 ? "order" : "orders"} · newest first</p></div></div><button type="button" onClick={() => { setLoading(true); void load(); }}><RefreshCw size={14} />Refresh</button></header>
    {message && <p className="order-feedback" role="alert">{message}</p>}
    {loading ? <div className="orders-loading">Loading customer orders…</div> : orders.length ? <div className="admin-orders-list">{orders.map((order) => <article className="admin-order-card" key={order.id}>
      <Link className="admin-order-image" href={`/shop/${order.slug}`} style={order.imageUrl ? { backgroundImage: `url(${order.imageUrl})` } : undefined} aria-label={`View ${order.title}`} />
      <div className="admin-order-product"><span className={`order-status status-${order.status}`}>{labels[order.status]}</span><Link href={`/shop/${order.slug}`}><h3>{order.title}</h3></Link><p>{order.category} · Qty {order.quantity} · {formatMMK(String(Number(order.unitPrice) * order.quantity))}</p><small>{order.paymentMethod?.replace("_", " ").toUpperCase()} · {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(order.createdAt))}</small></div>
      <div className="admin-order-customer"><strong>{order.customerName}</strong><a href={`mailto:${order.customerEmail}`}>{order.customerEmail}</a><small>Account · {order.userId.slice(0, 8)}</small></div>
      <label className="order-status-control"><span>Status</span><select value={order.status} onChange={(event) => void update(order, event.target.value as CustomerOrder["status"])}>{statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}</select></label>
      <Link className="admin-order-open" href={`/shop/${order.slug}`} aria-label={`Open ${order.title}`}><ArrowUpRight size={17} /></Link>
    </article>)}</div> : <div className="orders-empty"><span><PackageCheck size={23} /></span><h2>No customer orders yet</h2><p>Items customers add to My orders will appear here.</p></div>}
  </section>;
}
