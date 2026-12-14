"use client";

import Link from "next/link";
import { Globe, Music2, Phone, Send, ArrowUpRight } from "lucide-react";
import { usePathname } from "next/navigation";
import SiteLogo from "./site-logo";

const phone = "09790440779";

export default function SiteFooter() {
  const pathname = usePathname();
  if (pathname === "/chat" || pathname.startsWith("/admin")) return null;
  return <footer className="site-footer contact-footer">
    <div className="footer-contact-brand"><Link className="brand footer-brand" href="/"><SiteLogo /></Link><p>Thoughtful accessories for the devices you use every day.</p><a className="footer-phone" href="tel:+959790440779"><Phone size={16} />{phone}</a></div>
    <nav className="footer-nav" aria-label="Footer navigation"><h2>Explore</h2><Link href="/shop">Shop all</Link><Link href="/myorder">My orders</Link><Link href="/chat">Chat with us</Link></nav>
    <div className="footer-social"><h2>Follow and contact us</h2><div><a href="viber://chat?number=%2B959790440779" aria-label="Contact us on Viber"><Phone size={17} /></a><a href="https://t.me/+959790440779" target="_blank" rel="noreferrer" aria-label="Contact us on Telegram"><Send size={17} /></a><a href="https://www.tiktok.com/" target="_blank" rel="noreferrer" aria-label="Trust and Value on TikTok"><Music2 size={17} /></a><a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Trust and Value on Facebook"><Globe size={17} /></a></div><a className="footer-social-number" href="tel:+959790440779">Call us at {phone}<ArrowUpRight size={14} /></a></div>
    <p className="copyright">© 2026 Trust &amp; Value · Quality checked, fairly priced.</p>
  </footer>;
}
