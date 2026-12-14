"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { href: string; children: ReactNode; className?: string };

function CurrentLink({ href, children, className = "" }: Props) {
  const pathname = usePathname();
  const target = href.split("?")[0];
  const active = target === "/shop" ? pathname.startsWith("/shop") : target === "/chat" ? pathname === "/chat" || pathname === "/admin/chat" : target.startsWith("/login") ? false : pathname === target;
  return <Link href={href} className={`${className}${active ? " is-current" : ""}`} aria-current={active ? "page" : undefined}>{children}</Link>;
}

export default function StoreNavLink(props: Props) {
  return <Suspense fallback={<Link href={props.href} className={props.className}>{props.children}</Link>}><CurrentLink {...props} /></Suspense>;
}
