"use client";

import { useEffect } from "react";

export default function SessionHeartbeat() {
  useEffect(() => {
    const ping = () => {
      if (document.visibilityState === "visible") void fetch("/api/auth/heartbeat", { method: "POST", keepalive: true });
    };
    ping();
    const interval = window.setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);
  return null;
}
