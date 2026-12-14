"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, startTransition } from "react";
import Image from "next/image";
import { ArrowUpRight, Ban, CircleCheck, Clock3, LayoutDashboard, LogOut, PackagePlus, RefreshCw, Shield, Users, UserRoundPlus, Activity, MessageCircle, ShoppingBag, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import AdminProductManager from "./product-manager";
import AdminOrderManager from "./order-manager";
import { formatMMK } from "@/lib/currency";
import SiteLogo from "../site-logo";

type Tab = "dashboard" | "products" | "member" | "orders";
type Member = { id: string; name: string; username: string | null; email: string; role: "user" | "admin"; isBanned: boolean; online: boolean; createdAt: string; lastLoginAt: string | null; lastSeenAt: string | null; avatarUrl?: string };
type MonthMetric = { month: string; orders: number; amount: string; members: number };
type DashboardData = { registered: number; new_registrations: number; recent_logins: number; online: number; products: number; monthOrders: number; monthAmount: string; monthly: MonthMetric[]; activity: Pick<Member, "id" | "name" | "username" | "email" | "createdAt" | "lastLoginAt" | "avatarUrl">[] };

function MonthlyChart({ title, subtitle, labels, values, mode, format, color }: { title: string; subtitle: string; labels: string[]; values: number[]; mode: "line" | "bars" | "area"; format: "count" | "amount"; color: string }) {
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => `${24 + index * (552 / Math.max(values.length - 1, 1))},${158 - (value / max) * 125}`);
  const linePoints = points.join(" ");
  const areaPoints = values.length ? `24,158 ${linePoints} 576,158` : "";
  const last = values[values.length - 1] ?? 0;
  const valueLabel = format === "amount" ? formatMMK(String(last)) : last.toLocaleString();
  return <Card className={`monthly-chart-card chart-${mode}`}><CardHeader className="monthly-chart-heading"><div><CardTitle>{title}</CardTitle><CardDescription>{subtitle}</CardDescription></div><Badge variant="outline">12 months</Badge></CardHeader><CardContent><div className="monthly-chart-total"><strong>{valueLabel}</strong><span>{labels[labels.length - 1] || "This month"}</span></div><svg className="monthly-chart-svg" viewBox="0 0 600 180" role="img" aria-label={`${title} monthly trend`} preserveAspectRatio="none"><line x1="20" y1="33" x2="580" y2="33" /><line x1="20" y1="95" x2="580" y2="95" /><line x1="20" y1="158" x2="580" y2="158" />{mode === "bars" ? values.map((value, index) => { const height = (value / max) * 124; return <rect key={`${labels[index]}-${index}`} x={30 + index * 46} y={158 - height} width="26" height={height} rx="7" style={{ fill: color }} />; }) : <>{mode === "area" && <polygon points={areaPoints} style={{ fill: color }} />}<polyline points={linePoints} style={{ stroke: color }} />{mode === "line" && points.map((point, index) => { const [cx, cy] = point.split(","); return <circle key={index} cx={cx} cy={cy} r="3.5" style={{ fill: color }} />; })}</>}</svg><div className="monthly-chart-labels">{labels.map((month, index) => <span key={`${month}-${index}`}>{month}</span>)}</div></CardContent></Card>;
}

function date(value: string | null) {
  if (!value) return "Never";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function AdminDashboard({ section }: { section: Tab }) {
  const router = useRouter();
  const tab = section;
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [summaryResponse, membersResponse] = await Promise.all([
        fetch("/api/admin/dashboard", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
      ]);
      if (summaryResponse.ok) setDashboard(await summaryResponse.json() as DashboardData);
      if (membersResponse.ok) setMembers(await membersResponse.json() as Member[]);
    } catch {
      setMessage("Dashboard information could not be refreshed.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    startTransition(() => { void refresh(); });
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(timer);
  }, [refresh, section]);

  async function updateBan(member: Member) {
    setMessage("");
    const response = await fetch(`/api/admin/users/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBanned: !member.isBanned }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setMessage(result.error || "Account status could not be changed.");
      return;
    }
    await refresh();
  }

  const filteredMembers = members.filter((member) => `${member.name} ${member.username || ""} ${member.email}`.toLowerCase().includes(search.toLowerCase()));
  const metrics = [
    { label: "Members", value: dashboard?.registered ?? "—", note: `+${dashboard?.new_registrations ?? 0} this week`, icon: UserRoundPlus, tint: "sage" },
    { label: "Orders this month", value: dashboard?.monthOrders ?? "—", note: "Excludes cancelled orders", icon: ShoppingBag, tint: "blue" },
    { label: "Order value this month", value: dashboard ? formatMMK(dashboard.monthAmount) : "—", note: "Placed order value · MMK", icon: DollarSign, tint: "gold" },
    { label: "Online now", value: dashboard?.online ?? "—", note: "Active in the last 5 min", icon: CircleCheck, tint: "mint" },
    { label: "Products", value: dashboard?.products ?? "—", note: "In your catalogue", icon: PackagePlus, tint: "lilac" },
    { label: "New members", value: dashboard?.new_registrations ?? "—", note: "Joined in the last 7 days", icon: Activity, tint: "peach" },
  ];

  return <div className="admin-shell">
    <header className="admin-topbar">
      <Link className="admin-brand" href="/admin/dashboard"><SiteLogo /></Link>
      <nav className="admin-nav" aria-label="Admin navigation">
        <Link className={tab === "dashboard" ? "active" : ""} href="/admin/dashboard"><LayoutDashboard size={16} />Overview</Link>
        <Link className={tab === "products" ? "active" : ""} href="/admin/products"><PackagePlus size={16} />Products</Link>
        <Link className={tab === "member" ? "active" : ""} href="/admin/member"><Users size={16} />Members</Link>
        <Link className={tab === "orders" ? "active" : ""} href="/admin/orders"><ShoppingBag size={16} />Orders</Link>
        <Link href="/admin/chat"><MessageCircle size={16} />Chatbox</Link>
      </nav>
      <div className="admin-top-actions"><Badge variant="success"><span className="online-dot" />Admin</Badge><Link className="admin-view-site" href="/"><span>View site</span><ArrowUpRight size={15} /></Link><form action="/api/auth/logout" method="post"><Button type="submit" variant="ghost" size="icon" aria-label="Log out"><LogOut size={17} /></Button></form></div>
    </header>

    <main className="admin-canvas">
      <div className="admin-page-heading"><div><p className="eyebrow">TRUST &amp; VALUE · STORE</p><h1>{tab === "dashboard" ? "Good morning." : tab === "products" ? "Your catalogue." : tab === "orders" ? "Customer orders." : "Your community."}</h1><p>{tab === "dashboard" ? "A calm view of what’s happening across your shop." : tab === "products" ? "Add phone covers, earphones and PC accessories to your shop." : tab === "orders" ? "Review customer requests and keep order statuses up to date." : "See who has joined, signed in, and is here now."}</p></div><Button variant="outline" onClick={() => void refresh()}><RefreshCw size={15} />Refresh</Button></div>

      {message && <p role="alert" className="admin-alert">{message}</p>}
      {tab === "dashboard" && <>
        <section className="metric-grid" aria-label="Store overview">
          {metrics.map(({ label, value, note, icon: Icon, tint }) => <Card className="metric-card" key={label}><CardContent className="metric-content"><span className={`metric-icon ${tint}`}><Icon size={19} /></span><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong><span className="metric-note">{note}</span></CardContent></Card>)}
        </section>
        <section className="monthly-chart-grid" aria-label="Monthly shop performance">
          <MonthlyChart title="Order volume" subtitle="Placed orders by month · cancelled orders excluded" labels={(dashboard?.monthly || []).map((item) => item.month)} values={(dashboard?.monthly || []).map((item) => item.orders)} mode="line" format="count" color="#3277dc" />
          <MonthlyChart title="Monthly order value" subtitle="Order value by month · MMK" labels={(dashboard?.monthly || []).map((item) => item.month)} values={(dashboard?.monthly || []).map((item) => Number(item.amount))} mode="bars" format="amount" color="#15936b" />
          <MonthlyChart title="New member growth" subtitle="Customer accounts created each month" labels={(dashboard?.monthly || []).map((item) => item.month)} values={(dashboard?.monthly || []).map((item) => item.members)} mode="area" format="count" color="#8b5cf6" />
        </section>
        <section className="overview-grid">
          <Card className="activity-card"><CardHeader className="admin-card-heading"><div><CardTitle>Recent signups</CardTitle><CardDescription>The latest members to join Trust &amp; Value.</CardDescription></div><Button variant="ghost" size="sm" onClick={() => router.push("/admin/member")}>View all <ArrowUpRight size={14} /></Button></CardHeader><CardContent className="activity-list">
            {dashboard?.activity?.length ? dashboard.activity.slice(0, 5).map((member) => <div className="activity-row" key={member.id}><span className="member-avatar">{member.avatarUrl ? <Image src={member.avatarUrl} alt="" width={34} height={34} unoptimized style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} /> : member.name.slice(0, 1).toUpperCase()}</span><span className="activity-person"><strong>{member.name}</strong><small>{member.username ? `@${member.username}` : member.email}</small></span><span className="activity-date">{date(member.createdAt)}</span></div>) : <div className="dashboard-empty">{loading ? "Loading recent activity…" : "New member registrations will appear here."}</div>}
          </CardContent></Card>
          <Card className="online-card"><CardHeader><div className="online-card-title"><span className="live-pulse" /><div><CardTitle>Online now</CardTitle><CardDescription>Active in the past 5 minutes</CardDescription></div></div><span className="online-count">{dashboard?.online ?? 0}</span></CardHeader><CardContent><p>Member presence updates automatically while the storefront is open.</p><Button variant="outline" className="full-button" onClick={() => router.push("/admin/member")}>Manage members <ArrowUpRight size={15} /></Button></CardContent></Card>
        </section>
        <Card className="dashboard-tip"><span className="tip-icon"><Shield size={17} /></span><p><strong>Community care</strong><span>Ban or restore member access from the Members tab. Admin accounts are protected from moderation actions.</span></p><Badge variant="secondary">Moderation tools ready</Badge></Card>
      </>}

      {tab === "products" && <div className="admin-workspace"><AdminProductManager /></div>}
      {tab === "orders" && <div className="admin-workspace"><AdminOrderManager /></div>}
      {tab === "member" && <Card className="members-card"><CardHeader className="members-header"><div><CardTitle>Member directory</CardTitle><CardDescription>Manage accounts and review recent activity.</CardDescription></div><div className="members-tools"><Badge variant="success"><span className="online-dot" />{dashboard?.online ?? 0} online</Badge><Input aria-label="Search members" placeholder="Search name or email" value={search} onChange={(event) => setSearch(event.target.value)} /></div></CardHeader><CardContent className="table-wrap">
        <table className="member-table"><thead><tr><th>Member</th><th>Joined</th><th>Last sign-in</th><th>Status</th><th><span className="sr-only">Account actions</span></th></tr></thead><tbody>
          {filteredMembers.map((member) => <tr key={member.id}><td><div className="member-cell"><span className="member-avatar">{member.avatarUrl ? <Image src={member.avatarUrl} alt="" width={34} height={34} unoptimized style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} /> : member.name.slice(0, 1).toUpperCase()}</span><span><strong>{member.name}</strong><small>{member.username ? `@${member.username} · ${member.email}` : member.email}</small></span></div></td><td>{date(member.createdAt)}</td><td>{date(member.lastLoginAt)}</td><td>{member.isBanned ? <Badge variant="destructive">Banned</Badge> : member.online ? <Badge variant="success"><span className="online-dot" />Online</Badge> : <Badge variant="secondary">Active</Badge>}</td><td className="member-action-cell">{member.role === "admin" ? <Badge variant="outline"><Shield size={12} />Admin</Badge> : <Button variant={member.isBanned ? "outline" : "ghost"} size="sm" onClick={() => void updateBan(member)}>{member.isBanned ? <><CircleCheck size={14} />Unban</> : <><Ban size={14} />Ban</>}</Button>}</td></tr>)}
          {!filteredMembers.length && <tr><td colSpan={5} className="table-empty">{loading ? "Loading members…" : "No members match that search."}</td></tr>}
        </tbody></table>
      </CardContent></Card>}
      <footer className="admin-footer"><span>Trust &amp; Value Store</span><span><Clock3 size={13} /> Activity refreshes every 30 seconds</span></footer>
    </main>
  </div>;
}
