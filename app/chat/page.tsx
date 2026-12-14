import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import StoreHeader from "../store-header";
import Chatbox from "./chatbox";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";

async function ChatContent({ searchParams }: { searchParams: Promise<{ message?: string | string[] }> }) {
  await connection();
  const cookieStore = await cookies();
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (session?.role === "admin") redirect("/admin/chat");
  const params = await searchParams;
  const initialMessage = typeof params.message === "string" ? params.message : "";
  const loginNext = initialMessage ? `/chat?message=${encodeURIComponent(initialMessage)}` : "/chat";
  return <><section className="customer-chat-heading"><div><p className="eyebrow">CUSTOMER CARE</p><h1>Chatbox</h1><p>Send a message to our store team and we’ll get back to you here.</p></div></section>{session ? <Chatbox isAdmin={false} currentUserId={session.userId} initialMessage={initialMessage} /> : <div className="empty-state"><p>Please log in to chat with the store team.</p><Link className="primary-button" href={`/login?next=${encodeURIComponent(loginNext)}`}>Log in</Link></div>}</>;
}

export default function ChatPage({ searchParams }: PageProps<"/chat">) {
  return <main className="content-page chat-page"><StoreHeader /><Suspense fallback={<section className="customer-chat-heading"><div><p className="eyebrow">CUSTOMER CARE</p><h1>Chatbox</h1><p>Loading your conversation…</p></div></section>}><ChatContent searchParams={searchParams} /></Suspense></main>;
}
