"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import AddToOrderButton from "../../add-to-order-button";

export default function ProductActions({ productId, title, reactionCount: initialCount, loved: initiallyLoved, isAdmin = false }: { productId: string; title: string; reactionCount: number; loved: boolean; isAdmin?: boolean }) {
  const [loved, setLoved] = useState(initiallyLoved);
  const [reactionCount, setReactionCount] = useState(initialCount);
  const [saving, setSaving] = useState(false);

  async function toggleReaction() {
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/products/${productId}/like`, { method: "POST" });
      if (response.status === 401) {
        const returnTo = `${window.location.pathname}${window.location.search}`;
        window.location.assign(`/login?next=${encodeURIComponent(returnTo)}`);
        return;
      }
      if (response.ok) {
        const result = await response.json() as { loved: boolean; reactionCount: number };
        setLoved(result.loved); setReactionCount(result.reactionCount);
      }
    } finally { setSaving(false); }
  }

  return <div className="product-detail-actions"><button type="button" className={`detail-reaction${loved ? " is-loved" : ""}`} onClick={() => void toggleReaction()} disabled={saving} aria-label={`${loved ? "Remove reaction from" : "React to"} ${title}`} aria-pressed={loved}><Heart size={18} fill={loved ? "currentColor" : "none"} /><span>{reactionCount} {reactionCount === 1 ? "reaction" : "reactions"}</span></button>{!isAdmin && <AddToOrderButton productId={productId} title={title} variant="button" />}</div>;
}
