import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Hind_Siliguri, Zilla_Slab } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/store-provider";
import { Shell } from "@/components/shell";
const hind = Hind_Siliguri({ variable: "--font-hind", subsets: ["latin", "bengali"], weight: ["400", "500", "600", "700"] });
const zilla = Zilla_Slab({ variable: "--font-zilla", subsets: ["latin"], weight: ["600", "700"] });
export const metadata: Metadata = { title: { default: "BellReady", template: "%s | BellReady" }, description: "Verified substitutes who walk in ready to teach. A demo workforce and scheduling platform for schools." };
export const viewport: Viewport = { themeColor: "#1b2d70" };
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${hind.variable} ${zilla.variable}`}>
      <body><StoreProvider><Shell>{children}</Shell></StoreProvider></body>
    </html>
  );
}
