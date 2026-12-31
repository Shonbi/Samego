import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "SAMEGO — รีวิวและเครดิตวง",
  description:
    "รีวิวและเครดิตผลงานของวงดนตรี Samego ให้คะแนนด้านดนตรี โชว์โดยรวม และการจัดลิสต์เพลงให้เหมาะกับงาน",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-20 border-b border-white/15 bg-black/80 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
            <Link
              href="/"
              className="text-xl font-black tracking-[0.3em] text-red-500 transition-transform duration-200 hover:scale-105"
            >
              SAMEGO
            </Link>
            <nav className="flex items-center gap-5 text-sm text-white/80">
              <Link href="/#credits" className="nav-link hover:text-white">
                เครดิตผลงาน
              </Link>
              <Link href="/#reviews" className="nav-link hover:text-white">
                รีวิว
              </Link>
              <Link
                href="/review"
                className="rounded-full bg-red-600 px-4 py-1.5 font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-500 hover:shadow-[0_6px_18px_-6px_rgba(239,68,68,0.8)] active:scale-95"
              >
                เขียนรีวิว
              </Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="mt-20 border-t border-white/10 py-8 text-center text-sm text-white/40">
          © {new Date().getFullYear()} SAMEGO Band ·{" "}
          <Link href="/admin" className="hover:text-white/70">
            จัดการหลังบ้าน
          </Link>
        </footer>
      </body>
    </html>
  );
}
