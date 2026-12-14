"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, LogOut } from "lucide-react";
import HeaderCount from "./header-count";
import StoreAvatar from "./store-avatar";

type User = { name: string; email: string; role: "user" | "admin"; avatarUrl: string | null };

export default function StoreProfileMenu({ user, unreadMessages, unreadOrders }: { user: User; unreadMessages: number; unreadOrders: number }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function close(event: MouseEvent) { if (ref.current && !ref.current.contains(event.target as Node)) ref.current.open = false; }
    function escape(event: KeyboardEvent) { if (event.key === "Escape" && ref.current) ref.current.open = false; }
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, []);
  return <details ref={ref} className="profile-menu">
    <summary aria-label={`Open profile menu for ${user.name}`}><StoreAvatar name={user.name} src={user.avatarUrl} /><ChevronDown size={14} /><span className="sr-only">Profile menu</span></summary>
    <div className="profile-dropdown">
      <div className="profile-card-heading"><StoreAvatar name={user.name} src={user.avatarUrl} /><span><strong>{user.name}</strong><small>{user.email}</small></span></div>
      <div className="profile-menu-links">
        <Link href="/myprofile">View / change profile</Link><Link href="/">Home</Link><Link href="/shop">Shop</Link>
        {user.role !== "admin" && <Link href="/myorder">My orders<HeaderCount initialCount={unreadOrders} label="orders" /></Link>}
        <Link href={user.role === "admin" ? "/admin/chat" : "/chat"}>Messages<HeaderCount initialCount={unreadMessages} label="messages" /></Link>
        {user.role === "admin" && <Link href="/admin/dashboard"><LayoutDashboard size={15} />Admin dashboard</Link>}
      </div>
      <form action="/api/auth/logout" method="post"><button type="submit"><LogOut size={15} />Log out</button></form>
    </div>
  </details>;
}
