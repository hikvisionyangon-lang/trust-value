import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
type RegisterPageProps = { searchParams: Promise<{ error?: string }> };

async function RegisterContent({ searchParams }: RegisterPageProps) {
  const { error } = await searchParams;
  const message = error === "invalid"
    ? "Enter a name, valid email, and password with at least 8 characters."
    : error === "exists"
      ? "An account with that email already exists. Try logging in."
      : error === "server"
        ? "We couldn't create your account right now. Please try again later."
        : error === "configuration"
          ? "Account creation is temporarily unavailable. Please contact the store administrator."
        : error === "database"
          ? "We couldn't connect to the account database. Check the PostgreSQL credentials in the app's DATABASE_URL configuration."
          : null;

  return <main className="auth-shell"><section className="auth-card"><Link className="brand" href="/">trust<span>&amp; value</span></Link><h1>Join Trust &amp; Value.</h1><p>Create an account to save favourites, leave reviews, and checkout faster.</p>{message && <p className="auth-error" role="alert">{message}</p>}<form className="auth-form" action="/api/auth/register" method="post"><label>Your name<Input required minLength={2} name="name" type="text" autoComplete="name" /></label><label>Email address<Input required name="email" type="email" autoComplete="email" /></label><label>Password<Input required minLength={8} name="password" type="password" autoComplete="new-password" /></label><Button type="submit" size="lg">Create account</Button></form><p className="auth-switch">Already a member? <Link href="/login">Log in</Link></p></section></main>;
}

export default function RegisterPage(props: RegisterPageProps) {
  return <Suspense fallback={<main className="auth-shell"><section className="auth-card"><h1>Join Trust &amp; Value.</h1></section></main>}><RegisterContent {...props} /></Suspense>;
}
