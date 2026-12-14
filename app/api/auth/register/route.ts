import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createSession, sessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  let name = "";
  let email = "";
  let password = "";
  try {
    const form = await request.formData();
    name = String(form.get("name") || "").trim();
    email = String(form.get("email") || "").trim().toLowerCase();
    password = String(form.get("password") || "");
  } catch {
    return NextResponse.redirect(new URL("/register?error=invalid", request.url), 303);
  }

  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    return NextResponse.redirect(new URL("/register?error=invalid", request.url), 303);
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await db.query<{ id: string; name: string; email: string; role: "user" | "admin" }>(
      "INSERT INTO users (name, email, password_hash, last_login_at, last_seen_at) VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id, name, email, role",
      [name, email, passwordHash],
    );
    const user = result.rows[0];
    const response = NextResponse.redirect(new URL("/", request.url), 303);
    const cookie = sessionCookie(createSession({ userId: user.id, email: user.email, name: user.name, role: user.role }));
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === "23505") {
      return NextResponse.redirect(new URL("/register?error=exists", request.url), 303);
    }
    const databaseFailure = typeof code === "string" && (/^[0-9A-Z]{5}$/.test(code) || code.startsWith("ECONN"));
    console.error("Registration failed:", databaseFailure ? `database error ${code}` : error);
    if (databaseFailure) {
      return NextResponse.redirect(new URL("/register?error=database", request.url), 303);
    }
    return NextResponse.redirect(new URL("/register?error=server", request.url), 303);
  }
}
