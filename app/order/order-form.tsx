"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, CreditCard } from "lucide-react";
import { formatMMK } from "@/lib/currency";

type Product = { id: string; title: string; slug: string; category: string; price: string; imageUrl: string | null };
type PaymentMethod = "kbz_pay" | "aya_pay" | "yoma_pay";
const payments: { id: PaymentMethod; label: string; logo: string }[] = [
  { id: "kbz_pay", label: "KBZ Pay", logo: "/kbz-pay.svg" },
  { id: "aya_pay", label: "AYA Pay", logo: "/aya-pay.svg" },
  { id: "yoma_pay", label: "Yoma Pay", logo: "/yoma-pay.svg" },
];

export default function OrderForm() {
  const params = useSearchParams();
  const productId = params.get("productId") || "";
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [payment, setPayment] = useState<PaymentMethod>("kbz_pay");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    if (!productId) { setLoading(false); return; }
    void fetch(`/api/products/${encodeURIComponent(productId)}`, { cache: "no-store" }).then(async (res) => {
      if (res.ok) setProduct(await res.json() as Product);
    }).catch(() => setError("Product details could not be loaded.")).finally(() => setLoading(false));
  }, [productId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!product || sending) return;
    setSending(true); setError("");
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, quantity, paymentMethod: payment }) });
      if (response.status === 401) { window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`); return; }
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) { setError(result.error || "Your order could not be placed."); return; }
      setComplete(true);
    } catch { setError("Connection lost. Please try again."); }
    finally { setSending(false); }
  }

  if (loading) return <section className="content-heading"><h1>Place your order</h1><p>Loading product details…</p></section>;
  if (complete) return <section className="order-page-content"><div className="order-success"><span><Check size={23} /></span><p className="eyebrow">Order received</p><h1>Thank you for your order.</h1><p>Your order is now waiting for the store team. You have 3 minutes to cancel it from My orders.</p><Link className="primary-button" href="/myorder">View my orders</Link></div></section>;
  if (!product) return <section className="order-page-content"><div className="orders-empty"><h1>Product unavailable</h1><p>We couldn’t find that item in the shop.</p><Link className="navigation-button-link" href="/shop">Back to shop</Link></div></section>;

  return <section className="order-page-content">
    <Link className="order-back-link navigation-button-link" href={`/shop/${product.slug}`}><ArrowLeft size={16} />Back to product</Link>
    <header className="order-page-heading"><p className="eyebrow">Checkout</p><h1>Place your order</h1><p>Review your item, choose a quantity and select a payment method.</p></header>
    <form className="order-checkout" onSubmit={submit}>
      <article className="checkout-product"><div className="checkout-product-image" style={product.imageUrl ? { backgroundImage: `url(${product.imageUrl})` } : undefined} /><div><span>{product.category}</span><h2>{product.title}</h2><strong>{formatMMK(product.price)}</strong></div></article>
      <label className="checkout-field">Quantity<select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))}>{Array.from({ length: 99 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      <fieldset className="payment-field"><legend>Payment method</legend><div className="payment-select-wrap"><CreditCard size={17} /><select value={payment} onChange={(event) => setPayment(event.target.value as PaymentMethod)} aria-label="Payment method">{payments.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></div><div className="payment-brand-list">{payments.map((item) => <button type="button" className={`payment-brand${payment === item.id ? " is-selected" : ""}`} key={item.id} onClick={() => setPayment(item.id)} aria-label={`Select ${item.label}`}><img src={item.logo} alt="" /><small>{item.label}</small></button>)}</div></fieldset>
      <div className="checkout-total"><span>Total</span><strong>{formatMMK(String(Number(product.price) * quantity))}</strong></div>
      {error && <p className="profile-error" role="alert">{error}</p>}
      <button className="checkout-submit" disabled={sending}>{sending ? "Placing order…" : "Place order"}</button>
      <p className="checkout-cancel-note">You can cancel your order within 3 minutes after placing it.</p>
    </form>
  </section>;
}
