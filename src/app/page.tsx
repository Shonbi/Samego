import Link from "next/link";
import { HomeClient } from "@/components/HomeClient";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-5">
      {/* Hero */}
      <section className="py-16 text-center md:py-24">
        <div className="animate-fade-up mb-3 inline-flex items-center gap-2.5 text-sm tracking-[0.4em] text-red-500">
          <span
            className="inline-flex h-3 items-end gap-[2px]"
            aria-hidden="true"
          >
            <span
              className="eq-bar"
              style={{ animationDelay: "0s", animationDuration: "0.9s" }}
            />
            <span
              className="eq-bar"
              style={{ animationDelay: "0.2s", animationDuration: "1.15s" }}
            />
            <span
              className="eq-bar"
              style={{ animationDelay: "0.4s", animationDuration: "0.85s" }}
            />
            <span
              className="eq-bar"
              style={{ animationDelay: "0.15s", animationDuration: "1.05s" }}
            />
          </span>
          <span>LIVE BAND · REVIEWS &amp; CREDITS</span>
        </div>
        <h1 className="animate-title-shimmer bg-gradient-to-r from-red-500 via-white to-red-500 bg-clip-text text-6xl font-black tracking-[0.2em] text-transparent md:text-8xl">
          SAMEGO
        </h1>
        <p
          className="animate-fade-up mx-auto mt-5 max-w-xl text-white/70"
          style={{ animationDelay: "160ms" }}
        >
          เคยจ้างหรือเคยดูวง Samego เล่นสด?
          ช่วยให้คะแนนและเล่าประสบการณ์ให้เราฟังหน่อย
          ทุกรีวิวคือเครดิตที่ช่วยให้วงเติบโตต่อไป
        </p>
        <div
          className="animate-fade-up mt-8 flex flex-wrap justify-center gap-3"
          style={{ animationDelay: "240ms" }}
        >
          <Link href="/review" className="btn">
            <span aria-hidden="true">★</span> เขียนรีวิวให้ Samego
          </Link>
          <Link href="#credits" className="btn btn-ghost">
            ดูเครดิตผลงาน
          </Link>
        </div>
      </section>

      <HomeClient />
    </main>
  );
}
