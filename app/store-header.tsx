import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { LogOut, Menu } from "lucide-react";
import { db } from "@/lib/db";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";
import StoreSearch from "./store-search";
import HeaderCount from "./header-count";
import StoreProfileMenu from "./store-profile-menu";
import MobileMenu from "./mobile-menu";
import StoreAvatar from "./store-avatar";
import SiteLogo from "./site-logo";
import StoreNavLink from "./store-nav-link";

type StoreUser = { userId: string; name: string; email: string; role: "user" | "admin"; avatarUrl: string | null };

function StoreLinks({ user, unreadMessages, unreadOrders, mobile = false }: { user: StoreUser | null; unreadMessages: number; unreadOrders: number; mobile?: boolean }) {
  const chatHref = user?.role === "admin" ? "/admin/chat" : "/chat";
  return <nav className={mobile ? "mobile-menu-links" : "desktop-nav"} aria-label={mobile ? "Mobile navigation" : "Main navigation"}>
    <StoreNavLink href="/">Home</StoreNavLink>
    {user?.role === "admin" && <StoreNavLink href="/admin/dashboard">Admin dashboard</StoreNavLink>}
    <StoreNavLink href="/shop">Shop</StoreNavLink>
    {user?.role !== "admin" && <StoreNavLink href={user ? "/myorder" : "/login?next=%2Fmyorder"}>My orders{user && <HeaderCount initialCount={unreadOrders} label="orders" />}</StoreNavLink>}
    <StoreNavLink href={user ? chatHref : "/login?next=%2Fchat"}>Messages{user && <HeaderCount initialCount={unreadMessages} label="messages" />}</StoreNavLink>
    {user && <StoreNavLink href="/myprofile">My profile</StoreNavLink>}
  </nav>;
}

async function StoreHeaderContent({ searchValue }: { searchValue: string }) {
  await connection();
  const cookieStore = await cookies();
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  let user: StoreUser | null = null;
  let unreadMessages = 0;
  let unreadOrders = 0;

  if (session) {
    const result = await db.query<{ name: string; email: string; role: "user" | "admin"; avatarFile: string | null; unreadMessages: number; unreadOrders: number }>(
      `SELECT u.name, u.email, u.role, u.avatar_file AS "avatarFile",
         CASE WHEN u.role = 'admin'
           THEN (SELECT COUNT(*)::int FROM chat_messages m JOIN users sender ON sender.id = m.sender_id WHERE sender.role = 'user' AND m.read_at IS NULL)
           ELSE (SELECT COUNT(*)::int FROM chat_messages m JOIN users sender ON sender.id = m.sender_id WHERE m.user_id = u.id AND sender.role = 'admin' AND m.read_at IS NULL)
         END AS "unreadMessages",
         CASE WHEN u.role = 'admin' THEN 0
           ELSE (SELECT COUNT(*)::int FROM customer_orders o WHERE o.user_id = u.id AND o.user_seen_at IS NULL AND o.status <> 'cancelled')
         END AS "unreadOrders"
       FROM users u WHERE u.id = $1`,
      [session.userId],
    );
    const profile = result.rows[0];
    if (profile) {
      user = { userId: session.userId, name: profile.name, email: profile.email, role: profile.role, avatarUrl: profile.avatarFile ? "/api/profile/avatar" : null };
      unreadMessages = profile.unreadMessages;
      unreadOrders = profile.unreadOrders;
    }
  }

  return <header className="site-header">
    <Link className="brand" href="/" aria-label="Trust & Value home"><SiteLogo /></Link>
    <StoreLinks user={user} unreadMessages={unreadMessages} unreadOrders={unreadOrders} />
    <div className="header-actions">
      <StoreSearch initialValue={searchValue} />
      {user ? <StoreProfileMenu user={user} unreadMessages={unreadMessages} unreadOrders={unreadOrders} /> : <Link href="/login" className="header-cta">Log in</Link>}
    </div>
    <MobileMenu>
      <summary aria-label="Open menu"><Menu size={22} /><span className="sr-only">Menu</span></summary>
      <div className="mobile-menu-panel">
        <StoreSearch initialValue={searchValue} inputId="store-search-mobile" />
        <StoreLinks user={user} unreadMessages={unreadMessages} unreadOrders={unreadOrders} mobile />
        {user ? <div className="mobile-account"><div className="mobile-account-heading"><StoreAvatar name={user.name} src={user.avatarUrl} /><span><strong>{user.name}</strong><small>{user.email}</small></span></div><form action="/api/auth/logout" method="post"><button type="submit"><LogOut size={15} />Log out</button></form></div> : <Link href="/login" className="mobile-login">Log in</Link>}
      </div>
    </MobileMenu>
  </header>;
}

function HeaderFallback({ searchValue }: { searchValue: string }) {
  return <header className="site-header">
    <Link className="brand" href="/" aria-label="Trust & Value home"><SiteLogo /></Link>
    <StoreLinks user={null} unreadMessages={0} unreadOrders={0} />
    <div className="header-actions"><StoreSearch initialValue={searchValue} /><Link href="/login" className="header-cta">Log in</Link></div>
    <details className="mobile-menu"><summary aria-label="Open menu"><Menu size={22} /><span className="sr-only">Menu</span></summary><div className="mobile-menu-panel"><StoreSearch initialValue={searchValue} inputId="store-search-mobile" /><StoreLinks user={null} unreadMessages={0} unreadOrders={0} mobile /><Link href="/login" className="mobile-login">Log in</Link></div></details>
  </header>;
}

export default function StoreHeader({ searchValue = "" }: { searchValue?: string }) {
  return <Suspense fallback={<HeaderFallback searchValue={searchValue} />}><StoreHeaderContent searchValue={searchValue} /></Suspense>;
}
