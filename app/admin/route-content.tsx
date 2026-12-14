import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";
import { db } from "@/lib/db";
import AdminDashboard from "./admin-console";

type AdminSection = "dashboard" | "products" | "member" | "orders";

export async function AdminRouteContent({ section }: { section: AdminSection }) {
  await connection();
  const cookieStore = await cookies();
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login?next=%2Fadmin%2Fdashboard");
  const account = await db.query<{ role: "admin" | "user"; is_banned: boolean }>(
    "SELECT role, is_banned FROM users WHERE id = $1",
    [session.userId],
  );
  if (!account.rows[0] || account.rows[0].is_banned) redirect("/login?error=banned");
  if (account.rows[0].role !== "admin") redirect("/");
  return <AdminDashboard section={section} />;
}
