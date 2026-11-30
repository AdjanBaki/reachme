import type { Metadata, Viewport } from "next";
import { Geist_Mono, Manrope } from "next/font/google";
import Link from "next/link";
import { AppNav } from "@/components/app-nav";
import { LogoMark } from "@/components/icons";
import { TopBar } from "@/components/top-bar";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "ReachMe", template: "%s · ReachMe" },
  description: "Hitta kunder som redan letar efter dig",
};

export const viewport: Viewport = {
  themeColor: "#070708",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sv" className={`${manrope.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="app-ambient min-h-full">
        <div className="md:flex md:min-h-screen md:gap-5 md:p-5">
          {/* Icon rail on tablets and up */}
          <aside className="panel sticky top-5 hidden h-[calc(100vh-2.5rem)] w-[84px] shrink-0 flex-col items-center rounded-[2rem] py-6 md:flex">
            <Link href="/oversikt" aria-label="ReachMe, till översikten" className="transition-transform hover:scale-105">
              <LogoMark width={36} height={36} />
            </Link>
            <AppNav orientation="vertical" />
          </aside>

          {/* Logo and menu row on phones */}
          <div className="sticky top-0 z-20 border-b border-border bg-background/85 px-4 pt-3 pb-2 backdrop-blur-xl md:hidden">
            <Link href="/oversikt" className="mb-3 flex items-center gap-2 font-semibold tracking-tight">
              <LogoMark width={26} height={26} gradientId="rm-mobile" />
              ReachMe
            </Link>
            <AppNav orientation="horizontal" />
          </div>

          <main className="min-w-0 flex-1 px-4 py-5 md:px-2 md:py-3">
            <div className="mx-auto max-w-[1400px]">
              <TopBar />
              <div className="page-body">{children}</div>
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
