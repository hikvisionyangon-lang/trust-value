"use client";

import { ShoppingBag } from "lucide-react";

export default function AddToOrderButton({ productId, title, variant = "icon" }: { productId: string; title: string; variant?: "icon" | "button" | "compact" }) {
  const href = `/order?productId=${encodeURIComponent(productId)}`;
  return <span className={`add-order-wrap${variant !== "icon" ? " is-detail" : ""}`}>
    <a href={href} className={`add-order-button ${variant === "button" ? "add-order-button-wide" : variant === "compact" ? "add-order-button-compact" : "add-order-button-icon"}`} aria-label={`Order ${title}`} title={`Order ${title}`}>
      <ShoppingBag size={variant === "icon" ? 19 : 16} />{variant !== "icon" && <span>{variant === "compact" ? "Order" : "Add to order"}</span>}
    </a>
  </span>;
}
