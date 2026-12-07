import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Manrope, Inter } from "next/font/google";
import "./globals.css";
import { SiteProvider } from "@/components/SiteProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { getSiteContentMap } from "@/lib/site-content";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600"],
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteContentMap();
  return {
    title: {
      default: "AIEA — Artificial Intelligence Excellence Academy | LEARN. MASTER. EXCEL.",
      template: "%s | AIEA — Artificial Intelligence Excellence Academy",
    },
    description:
      site["site.seoDescription"] ||
      "Artificial Intelligence Excellence Academy (AIEA) is a global, online-first institution delivering accessible AI education, applied diplomas, executive leadership tracks, and verifiable professional credentials.",
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const site = await getSiteContentMap();
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#090D16] antialiased">
        <SiteProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer site={site} />
          <AiAssistantWidget />
        </SiteProvider>
      </body>
    </html>
  );
}
