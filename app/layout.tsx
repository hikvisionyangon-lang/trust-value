import type { Metadata } from "next";
import { Suspense } from "react";
import { DM_Sans, Playfair_Display } from "next/font/google";
import SessionHeartbeat from "./session-heartbeat";
import SiteFooter from "./site-footer";
import "./globals.css";

const dmSans = DM_Sans({ variable: "--font-sans", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-display", subsets: ["latin"] });
export const metadata: Metadata = { title: "Trust & Value | Phone & PC Accessories", description: "Phone covers, earphones, PC accessories and more — trusted quality, honest prices.", icons: { icon: "/logo.png", shortcut: "/logo.png", apple: "/logo.png" }, openGraph: { title: "Trust & Value | Phone & PC Accessories", description: "Phone covers, earphones, PC accessories and more — trusted quality, honest prices.", images: ["/logo.png"] } };
export default function RootLayout({ children }: LayoutProps<"/">) { return <html lang="en" className={`${dmSans.variable} ${playfair.variable}`}><body><SessionHeartbeat />{children}<Suspense fallback={null}><SiteFooter /></Suspense></body></html>; }
