import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Chatbox from "../../chat/chatbox";
import SiteLogo from "../../site-logo";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";

async function AdminInbox() {
  await connection();
  const cookieStore = await cookies();
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (session?.role !== "admin") redirect("/chat");
  return <><header className="admin-messenger-bar"><Link href="/admin/dashboard" className="admin-messenger-brand"><SiteLogo /></Link><nav className="admin-messenger-actions" aria-label="Admin shortcuts"><Link href="/admin/dashboard" className="navigation-button-link">Admin dashboard</Link><Link href="/" className="admin-messenger-store navigation-button-link">View storefront <span>↗</span></Link></nav></header><section className="admin-messenger-heading"><div><p className="eyebrow">CUSTOMER CARE</p><h1>Support inbox</h1><p>Conversations with your customers, all in one place.</p></div></section><Chatbox isAdmin currentUserId={session.userId} /></>;
}

export default function AdminChatPage() {
  return <main className="admin-messenger-page"><Suspense fallback={<div className="admin-messenger-loading">Opening support inbox…</div>}><AdminInbox /></Suspense></main>;
}
