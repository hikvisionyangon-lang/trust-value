import "server-only";
import jwt from "jsonwebtoken";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "trust_value_session";
export type Session = { userId: string; email: string; name: string; role: "user" | "admin" };

function secret() { const value = process.env.AUTH_SECRET; if (!value) throw new Error("AUTH_SECRET is not configured."); return value; }
export function createSession(user: Session) { return jwt.sign(user, secret(), { expiresIn: "7d" }); }
export function getSessionFromToken(token?: string): Session | null {
  if (!token) return null;
  try { return jwt.verify(token, secret()) as Session; } catch { return null; }
}
export function getRequestSession(request: NextRequest): Session | null {
  return getSessionFromToken(request.cookies.get(SESSION_COOKIE)?.value);
}
export async function getActiveRequestSession(request: NextRequest): Promise<Session | null> {
  const session = getRequestSession(request);
  if (!session) return null;
  const result = await db.query<{ role: Session["role"]; is_banned: boolean }>(
    "SELECT role, is_banned FROM users WHERE id = $1",
    [session.userId],
  );
  const user = result.rows[0];
  if (!user || user.is_banned) return null;
  return { ...session, role: user.role };
}
export function sessionCookie(token: string) { return { name: SESSION_COOKIE, value: token, options: { httpOnly: true, maxAge: 60 * 60 * 24 * 7, path: "/", sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" } }; }
