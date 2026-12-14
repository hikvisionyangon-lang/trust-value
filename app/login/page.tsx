import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
type LoginPageProps = { searchParams: Promise<{ error?: string; next?: string }> };

async function LoginContent({ searchParams }: LoginPageProps) {
  const { error, next } = await searchParams;
  const message = error === "invalid"
    ? "That username or email and password don't match. Please try again."
    : error === "banned"
      ? "This account is paused. Please contact the Trust &amp; Value team if you need help."
    : error === "server"
      ? "We couldn't log you in right now. Please try again later."
      : error === "configuration"
        ? "The login service is missing its authentication configuration. Please contact the store administrator."
      : error === "database"
        ? "We couldn't connect to the account database. Check the PostgreSQL credentials in the app's DATABASE_URL configuration."
        : null;

  return <main className="auth-shell"><section className="auth-card"><Link className="brand" href="/">trust<span>&amp; value</span></Link><h1>Welcome back.</h1><p>Log in to save your favourites and join the conversation.</p>{message && <p className="auth-error" role="alert">{message}</p>}<form className="auth-form" action="/api/auth/login" method="post">{next && <input type="hidden" name="next" value={next} />}<label>Email or username<Input required name="identifier" type="text" autoComplete="username" /></label><label>Password<Input required name="password" type="password" autoComplete="current-password" /></label><Button type="submit" size="lg">Log in</Button></form><p className="auth-switch">New here? <Link href="/register">Create an account</Link></p></section></main>;
}

export default function LoginPage(props: LoginPageProps) {
  return <Suspense fallback={<main className="auth-shell"><section className="auth-card"><h1>Welcome back.</h1></section></main>}><LoginContent {...props} /></Suspense>;
}
