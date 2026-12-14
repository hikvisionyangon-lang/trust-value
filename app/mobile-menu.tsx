"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function MobileMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function close(event: MouseEvent) { if (ref.current && !ref.current.contains(event.target as Node)) ref.current.open = false; }
    function escape(event: KeyboardEvent) { if (event.key === "Escape" && ref.current) ref.current.open = false; }
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, []);
  return <details ref={ref} className="mobile-menu">{children}</details>;
}
