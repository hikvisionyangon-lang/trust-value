import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function NotFound() {
  return <main className="not-found-page"><section className="not-found-card">
    <span className="not-found-number">404</span><p className="eyebrow"><Sparkles size={13} /> A little detour</p><h1>This page it is out of stock.<br /><em>Sorry!</em></h1>
    <p>That page isn’t here. Let’s get you back to the good things.</p>
    <Link className="not-found-link" href="/"><ArrowLeft size={16} />Back to Trust &amp; Value</Link>
  </section></main>;
}
