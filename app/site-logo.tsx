"use client";

import Image from "next/image";
import { useState } from "react";

export default function SiteLogo({ className = "" }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className={`brand-text-fallback ${className}`}>trust<span>&amp; value</span></span>;
  return <Image src="/logo.png" alt="Trust & Value" width={168} height={112} priority className={`site-logo-img ${className}`} onError={() => setFailed(true)} />;
}
