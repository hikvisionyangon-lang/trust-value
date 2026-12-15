import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession, sessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const identifier = String(form.get("identifier") || form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("password") || "");
    const requestedNext = String(form.get("next") || "");
    const result = await db.query<{ id: string; name: string; email: string; role: "user" | "admin"; password_hash: string; is_banned: boolean }>(
      "SELECT id, name, email, role, password_hash, is_banned FROM users WHERE lower(email) = $1 OR lower(username) = $1 ORDER BY CASE WHEN lower(email) = $1 THEN 0 ELSE 1 END LIMIT 1", [identifier],
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "invalid");
      if (requestedNext) loginUrl.searchParams.set("next", requestedNext);
      return NextResponse.redirect(loginUrl, 303);
    }
    if (user.is_banned) return NextResponse.redirect(new URL("/login?error=banned", request.url), 303);
    await db.query("UPDATE users SET last_login_at = NOW(), last_seen_at = NOW() WHERE id = $1", [user.id]);

    const safeNext = requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\")
      ? requestedNext
      : null;
    const destination = user.role === "admin"
      ? safeNext || "/admin/dashboard"
      : safeNext?.startsWith("/admin") ? "/" : safeNext || "/";
    const response = NextResponse.redirect(new URL(destination, request.url), 303);
    const cookie = sessionCookie(createSession({ userId: user.id, email: user.email, name: user.name, role: user.role }));
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error) {
    const code = (error as { code?: string })?.code;
    const errorMessage = error instanceof Error ? error.message : "";
    const databaseFailure = (typeof code === "string" && (/^[0-9A-Z]{5}$/.test(code) || code.startsWith("ECONN"))) || errorMessage.includes("DATABASE_URL");
    const authConfigurationFailure = errorMessage.includes("AUTH_SECRET");
    console.error("Login failed:", databaseFailure ? `database error ${code || "configuration missing"}` : authConfigurationFailure ? "AUTH_SECRET is not configured." : "unexpected error");
    if (databaseFailure) {
      return NextResponse.redirect(new URL("/login?error=database", request.url), 303);
    }
    if (authConfigurationFailure) {
      return NextResponse.redirect(new URL("/login?error=configuration", request.url), 303);
    }
    return NextResponse.redirect(new URL("/login?error=server", request.url), 303);
  }
}
