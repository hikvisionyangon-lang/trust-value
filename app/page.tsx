import ProductFeed from "./product-feed";
import HeroSlideshow from "./hero-slideshow";
import StoreHeader from "./store-header";
import { ArrowUpRight } from "lucide-react";

function Arrow() { return <span aria-hidden="true">→</span>; }

export default function Home() {
  return <main>
    <div className="announcement">Trusted quality at honest prices <span>✦</span> Free delivery on orders over 50,000 MMK</div>
    <StoreHeader />
    <section className="hero"><HeroSlideshow /><div className="hero-content"><p className="eyebrow">Phone &amp; PC accessories, delivered</p><h1>Gear you<br /><em>can trust.</em></h1><p className="hero-copy">Phone covers, earphones, chargers and PC gear from brands you know — checked, priced fairly and shipped fast.</p><a className="primary-button" href="#shop">Shop best sellers <Arrow /></a></div><div className="hero-note"><span className="orbit">✦</span>Checked quality.<br />Honest prices.</div></section>
    <section className="benefits" aria-label="Our promises"><div><span>01</span><p>Quality checked<br />before dispatch</p></div><div><span>02</span><p>Fast delivery<br />nationwide</p></div><div><span>03</span><p>7-day easy<br />returns</p></div></section>
    <section className="shop-section" id="shop"><ProductFeed /></section>
    <section className="story-section" id="categories"><div className="story-image"><div className="story-sun">Trust<br />&amp; Value</div></div><div className="story-copy"><p className="eyebrow">Phone covers · Earphones · PC gear</p><h2>Everything for<br /><em>your devices.</em></h2><p>From shockproof phone covers and bass-heavy earphones to keyboards, mice and chargers — we stock the everyday accessories you need, at prices that make sense.</p><a className="line-link" href="/shop">Browse all products <Arrow /></a></div></section>
    <section className="why-us-section"><div className="why-us-heading"><p className="eyebrow">Why Trust &amp; Value</p><h2>Good gear.<br /><em>Good people.</em></h2><p>We make it easier to find useful accessories, choose with confidence, and get help when you need it.</p></div><div className="why-us-cards"><article><span>01</span><h3>Quality checked</h3><p>Products are reviewed before they make it into our collection.</p></article><article><span>02</span><h3>Fair prices</h3><p>Clear pricing on everyday accessories for phones and computers.</p></article><article><span>03</span><h3>Here to help</h3><p>Message our store team for product questions and order updates.</p></article></div></section>
    <section className="contact-us-section" id="contact-us"><div><p className="eyebrow">Contact us</p><h2>Need a hand choosing?</h2><p>Call or message the store. We’re happy to help with products and orders.</p></div><a className="contact-us-button" href="tel:+959790440779"><span><small>Call the store</small><strong>09790440779</strong></span><ArrowUpRight size={19} /></a></section>
  </main>;
}
