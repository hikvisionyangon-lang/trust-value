import { connection } from "next/server";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import StoreHeader from "../store-header";
import ProfileEditor from "./profile-editor";
import { db } from "@/lib/db";
import { getSessionFromToken, SESSION_COOKIE } from "@/lib/auth";

async function MyProfileContent() {
  await connection();
  const cookieStore = await cookies();
  const session = getSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) return <section className="profile-page-content"><header className="profile-page-heading"><p className="eyebrow">Your account</p><h1>My profile</h1><p>Log in to view your account and manage your profile photo.</p></header><div className="empty-state"><Link className="primary-button" href="/login?next=%2Fmyprofile">Log in</Link></div></section>;
  const result = await db.query<{ name: string; email: string; role: "user" | "admin"; avatarFile: string | null }>(
    "SELECT name, email, role, avatar_file AS \"avatarFile\" FROM users WHERE id = $1",
    [session.userId],
  );
  const profile = result.rows[0];
  if (!profile) return <section className="profile-page-content"><header className="profile-page-heading"><p className="eyebrow">Your account</p><h1>My profile</h1><p>Your account could not be loaded.</p></header></section>;
  return <section className="profile-page-content"><header className="profile-page-heading"><p className="eyebrow">Your account</p><h1>My profile</h1><p>Manage your account photo and see your store activity.</p></header><ProfileEditor profile={profile} /></section>;
}

export default function MyProfilePage() {
  return <main className="content-page profile-content-page"><StoreHeader /><Suspense fallback={<section className="profile-page-content"><h1>My profile</h1><p>Loading your account…</p></section>}><MyProfileContent /></Suspense></main>;
}
