"use client";

import { useEffect, useState } from "react";

export default function HeaderCount({ initialCount = 0, label }: { initialCount?: number; label: string }) {
  const [count, setCount] = useState(initialCount);
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch("/api/profile/status", { cache: "no-store" });
        if (!response.ok) return;
        const status = await response.json() as { unreadMessages?: number; unreadOrders?: number };
        if (active) setCount(label === "messages" ? status.unreadMessages ?? 0 : status.unreadOrders ?? 0);
      } catch { /* Keep the last known badge count while offline. */ }
    }
    const timer = window.setInterval(() => void refresh(), 4000);
    return () => { active = false; window.clearInterval(timer); };
  }, [label]);

  return count > 0 ? <span className="header-count" aria-label={`${count} unread ${label}`}>{count > 99 ? "99+" : count}</span> : null;
}
