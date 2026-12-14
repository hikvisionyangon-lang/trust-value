import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";

export default async function SiteAdminLink() {
  await connection();
  const cookieStore = await cookies();
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (session?.role !== "admin") return null;
  return <Link className="site-admin-link" href="/admin/dashboard">Admin <span aria-hidden="true">↗</span></Link>;
}
