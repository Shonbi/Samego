"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatedBar } from "@/components/AnimatedBar";
import { Reveal } from "@/components/Reveal";
import { ReviewImage } from "@/components/ReviewImage";
import { Stars } from "@/components/Stars";
import {
  CATEGORIES,
  fetchPublicHomeData,
  formatDate,
  type Averages,
  type GigWithStats,
  type Review,
} from "@/lib/stats";
import { isSupabaseConfigured } from "@/lib/supabase";

const EMPTY_OVERALL: Averages = {
  count: 0,
  music: 0,
  show: 0,
  setlist: 0,
  total: 0,
};

const INITIAL_VISIBLE_REVIEWS = 50;

export function HomeClient() {
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState("");
  const [overall, setOverall] = useState<Averages>(EMPTY_OVERALL);
  const [gigList, setGigList] = useState<GigWithStats[]>([]);
  const [reviewList, setReviewList] = useState<Review[]>([]);
  const [showAllReviews, setShowAllReviews] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let cancelled = false;
    fetchPublicHomeData()
      .then((data) => {
        if (cancelled) return;
        setOverall(data.overall);
        setGigList(data.gigs);
        setReviewList(data.reviews);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "ไม่สามารถโหลดข้อมูลจากฐานข้อมูลได้",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!isSupabaseConfigured) {
    return (
      <section className="card p-6 text-center md:p-8">
        <div className="text-lg font-bold text-red-400">
          ยังไม่ได้เชื่อมต่อฐานข้อมูล Supabase
        </div>
        <p className="mt-2 text-sm text-white/65">
          กรุณาตั้งค่า{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">
            NEXT_PUBLIC_SUPABASE_URL
          </code>{" "}
          และ{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>{" "}
          ใน <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.env.local</code>{" "}
          หรือ GitHub Repository Secrets
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="card border-red-500/40 bg-red-600/10 p-6 text-center md:p-8">
        <div className="font-bold text-red-300">โหลดข้อมูลไม่สำเร็จ</div>
        <p className="mt-1 text-sm text-white/70">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn mt-4"
        >
          ลองใหม่อีกครั้ง
        </button>
      </section>
    );
  }

  const displayedReviews = showAllReviews
    ? reviewList
    : reviewList.slice(0, INITIAL_VISIBLE_REVIEWS);

  return (
    <>
      {/* Overall score */}
      <Reveal>
        <section className="card card-interactive p-6 md:p-8">
          <div className="grid gap-8 md:grid-cols-[220px_1fr]">
            <div className="flex flex-col items-center justify-center text-center">
              <div className="text-6xl font-black text-red-500">
                {loading ? "…" : overall.count ? overall.total.toFixed(2) : "–"}
              </div>
              <Stars value={overall.total} size="text-2xl" />
              <div className="mt-2 text-sm text-white/60">
                {loading
                  ? "กำลังโหลดคะแนน..."
                  : `คะแนนเฉลี่ยรวม · ${overall.count} รีวิว`}
              </div>
            </div>
            <div className="space-y-5">
              {CATEGORIES.map((c) => {
                const v = overall[c.key];
                return (
                  <div key={c.key}>
                    <div className="mb-1 flex items-baseline justify-between gap-3">
                      <span className="font-semibold">
                        {c.icon} {c.label}
                      </span>
                      <span className="font-bold text-red-500">
                        {loading ? "…" : overall.count ? v.toFixed(2) : "–"}
                        <span className="text-xs text-white/40"> / 5</span>
                      </span>
                    </div>
                    <AnimatedBar percent={(v / 5) * 100} />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Credits */}
      <section id="credits" className="scroll-mt-20 pt-16">
        <Reveal>
          <h2 className="text-2xl font-bold">🏆 เครดิตผลงาน</h2>
          <p className="mt-1 text-sm text-white/60">
            งานที่ Samego เคยขึ้นเล่น พร้อมคะแนนเฉลี่ยจากผู้ที่อยู่ในงานนั้น
          </p>
        </Reveal>
        {loading ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="card h-32 animate-pulse bg-white/[0.04] p-5"
              />
            ))}
          </div>
        ) : gigList.length === 0 ? (
          <Reveal delay={80}>
            <div className="card mt-5 p-8 text-center text-white/50">
              ยังไม่มีผลงานที่บันทึกไว้
            </div>
          </Reveal>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {gigList.map((g, idx) => (
              <Reveal key={g.id} delay={Math.min(idx * 70, 280)}>
                <div className="card card-interactive h-full p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-bold">{g.name}</div>
                      <div className="text-sm text-white/60">
                        {[g.venue, formatDate(g.eventDate)]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-red-500/30 bg-red-600/20 px-3 py-1 text-xs text-red-300">
                      {g.eventType}
                    </span>
                  </div>
                  {g.stats.count > 0 ? (
                    <div className="mt-4">
                      <div className="flex items-center gap-2">
                        <Stars value={g.stats.total} />
                        <span className="font-bold text-red-500">
                          {g.stats.total.toFixed(2)}
                        </span>
                        <span className="text-xs text-white/50">
                          ({g.stats.count} รีวิว)
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
                        <span>ดนตรี {g.stats.music.toFixed(1)}</span>
                        <span>โชว์ {g.stats.show.toFixed(1)}</span>
                        <span>ลิสต์เพลง {g.stats.setlist.toFixed(1)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 text-sm text-white/40">
                      ยังไม่มีรีวิวสำหรับงานนี้
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Reviews */}
      <section id="reviews" className="scroll-mt-20 pt-16">
        <Reveal>
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold">💬 รีวิวล่าสุด</h2>
            <Link
              href="/review"
              className="nav-link text-sm text-red-400 hover:text-red-300"
            >
              + เขียนรีวิว
            </Link>
          </div>
        </Reveal>
        {loading ? (
          <div className="mt-5 space-y-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="card h-36 animate-pulse bg-white/[0.04] p-5"
              />
            ))}
          </div>
        ) : reviewList.length === 0 ? (
          <Reveal delay={80}>
            <div className="card mt-5 p-8 text-center text-white/50">
              ยังไม่มีรีวิว — เป็นคนแรกที่รีวิว Samego สิ!
            </div>
          </Reveal>
        ) : (
          <div className="mt-5 space-y-4">
            {displayedReviews.map((r, idx) => {
              const avg = (r.musicRating + r.showRating + r.setlistRating) / 3;
              return (
                <Reveal key={r.id} delay={Math.min(idx * 60, 240)}>
                  <article className="card card-interactive p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold">{r.reviewerName}</span>
                        <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/70">
                          {r.reviewerRole}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Stars value={avg} />
                        <span className="font-bold text-red-500">
                          {avg.toFixed(1)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1 text-xs text-white/50">
                      {[r.eventName, formatDate(r.createdAt)]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                    {r.comment && (
                      <p className="mt-3 whitespace-pre-line text-white/85">
                        {r.comment}
                      </p>
                    )}
                    {r.imageUrl && (
                      <ReviewImage
                        src={r.imageUrl}
                        alt={`รูปภาพรีวิวจาก ${r.reviewerName}`}
                      />
                    )}
                    <div className="mt-4 grid gap-2 text-xs sm:grid-cols-3">
                      <Pill label="🎸 ดนตรี" v={r.musicRating} />
                      <Pill label="🎤 โชว์โดยรวม" v={r.showRating} />
                      <Pill
                        label="🎶 ลิสต์เพลง/เหมาะกับงาน"
                        v={r.setlistRating}
                      />
                    </div>
                  </article>
                </Reveal>
              );
            })}
            {!showAllReviews && reviewList.length > INITIAL_VISIBLE_REVIEWS && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllReviews(true)}
                  className="btn btn-ghost"
                >
                  ดูรีวิวทั้งหมด ({reviewList.length} รีวิว)
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function Pill({ label, v }: { label: string; v: number }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
      <span className="text-white/70">{label}</span>
      <span className="font-bold text-red-500">{v} ★</span>
    </div>
  );
}
