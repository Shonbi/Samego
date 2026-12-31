"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ReviewImage } from "@/components/ReviewImage";
import {
  EVENT_TYPES,
  addGig,
  checkIsAdmin,
  deleteGig,
  deleteReview,
  fetchAdminData,
  formatDate,
  toggleReviewVisibility,
  type GigWithStats,
  type Review,
} from "@/lib/stats";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export default function AdminClient() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [adminAllowed, setAdminAllowed] = useState<boolean | null>(null);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Dashboard data state
  const [loadingData, setLoadingData] = useState(false);
  const [actionError, setActionError] = useState("");
  const [gigList, setGigList] = useState<GigWithStats[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);

  // New gig form state
  const [gigName, setGigName] = useState("");
  const [gigVenue, setGigVenue] = useState("");
  const [gigEventType, setGigEventType] = useState<string>(EVENT_TYPES[0]);
  const [gigEventDate, setGigEventDate] = useState("");
  const [gigBusy, setGigBusy] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    setActionError("");
    try {
      const allowed = await checkIsAdmin();
      setAdminAllowed(allowed);
      if (!allowed) return;
      const data = await fetchAdminData();
      setGigList(data.gigs);
      setAllReviews(data.allReviews);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "โหลดข้อมูลหลังบ้านไม่สำเร็จ",
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const supabase = getSupabase();
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const nextSession = data.session ?? null;
        setSession(nextSession);
        if (nextSession) setLoadingData(true);
        setAuthReady(true);
      })
      .catch(() => {
        if (mounted) setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession) {
        setLoadingData(true);
        setActionError("");
      } else {
        setLoadingData(false);
        setAdminAllowed(null);
        setGigList([]);
        setAllReviews([]);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;

    checkIsAdmin()
      .then(async (allowed) => {
        if (cancelled) return;
        setAdminAllowed(allowed);
        if (!allowed) return;
        const data = await fetchAdminData();
        if (cancelled) return;
        setGigList(data.gigs);
        setAllReviews(data.allReviews);
      })
      .catch((err) => {
        if (cancelled) return;
        setActionError(
          err instanceof Error ? err.message : "โหลดข้อมูลหลังบ้านไม่สำเร็จ",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [session]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginBusy(true);
    try {
      const supabase = getSupabase();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setLoginError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "เข้าสู่ระบบไม่สำเร็จ");
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleLogout() {
    const supabase = getSupabase();
    await supabase.auth.signOut();
    setPassword("");
  }

  async function handleAddGig(e: React.FormEvent) {
    e.preventDefault();
    if (!gigName.trim()) return;
    setActionError("");
    setGigBusy(true);
    try {
      await addGig({
        name: gigName,
        venue: gigVenue,
        eventType: gigEventType,
        eventDate: gigEventDate,
      });
      setGigName("");
      setGigVenue("");
      setGigEventDate("");
      await loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "เพิ่มผลงานไม่สำเร็จ");
    } finally {
      setGigBusy(false);
    }
  }

  async function handleDeleteGig(id: number, name: string) {
    if (!window.confirm(`ต้องการลบผลงาน "${name}" ใช่หรือไม่?`)) return;
    setActionError("");
    setBusyKey(`gig-${id}`);
    try {
      await deleteGig(id);
      await loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "ลบผลงานไม่สำเร็จ");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleReview(r: Review) {
    setActionError("");
    setBusyKey(`toggle-${r.id}`);
    try {
      await toggleReviewVisibility(r.id, !r.visible);
      await loadDashboard();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "อัปเดตสถานะรีวิวไม่สำเร็จ",
      );
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteReview(r: Review) {
    if (
      !window.confirm(
        `ต้องการลบรีวิวจาก "${r.reviewerName}" ถาวรใช่หรือไม่?`,
      )
    ) {
      return;
    }
    setActionError("");
    setBusyKey(`del-${r.id}`);
    try {
      await deleteReview(r.id, r.imageUrl);
      await loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "ลบรีวิวไม่สำเร็จ");
    } finally {
      setBusyKey(null);
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto max-w-lg px-5 py-20">
        <div className="card space-y-3 p-6 text-center">
          <h1 className="text-xl font-bold text-red-400">
            ยังไม่ได้ตั้งค่า Supabase
          </h1>
          <p className="text-sm text-white/70">
            ตั้งค่า{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            และ{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            ก่อนเข้าใช้งานระบบหลังบ้าน
          </p>
        </div>
      </main>
    );
  }

  if (!authReady) {
    return (
      <main className="mx-auto max-w-sm px-5 py-20 text-center text-white/60">
        กำลังตรวจสอบสถานะการเข้าสู่ระบบ...
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto max-w-sm px-5 py-20">
        <form onSubmit={handleLogin} className="card space-y-4 p-6">
          <div>
            <h1 className="text-xl font-bold">เข้าสู่ระบบหลังบ้าน</h1>
            <p className="mt-1 text-xs text-white/50">
              ลงชื่อเข้าใช้ด้วยบัญชีแอดมิน Supabase Auth
            </p>
          </div>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
            placeholder="อีเมลแอดมิน"
          />
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
            placeholder="รหัสผ่าน"
          />
          {loginError && <p className="text-sm text-red-400">{loginError}</p>}
          <button type="submit" disabled={loginBusy} className="btn w-full">
            {loginBusy ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </button>
        </form>
      </main>
    );
  }

  if (adminAllowed === false) {
    const signedEmail = session.user.email ?? "";
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <div className="card space-y-4 p-6">
          <h1 className="text-xl font-bold text-red-400">
            บัญชีนี้ยังไม่มีสิทธิ์แอดมิน
          </h1>
          <p className="text-sm text-white/75">
            เข้าสู่ระบบด้วย{" "}
            <span className="font-semibold text-white">{signedEmail}</span>{" "}
            แล้ว แต่ยังไม่ได้เพิ่มอีเมลนี้ลงในตาราง{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">
              public.admin_users
            </code>
          </p>
          <p className="text-xs text-white/60">
            ให้นำคำสั่ง SQL ด้านล่างไปรันใน Supabase Dashboard → SQL Editor:
          </p>
          <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black/70 p-3 text-xs text-red-300">
            {`insert into public.admin_users (email)\nvalues ('${signedEmail}')\non conflict (email) do nothing;`}
          </pre>
          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" onClick={loadDashboard} className="btn">
              ตรวจสอบสิทธิ์อีกครั้ง
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-ghost"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">จัดการหลังบ้าน</h1>
          {session.user.email && (
            <p className="text-xs text-white/50">{session.user.email}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-ghost !px-4 !py-1.5 text-sm"
        >
          ออกจากระบบ
        </button>
      </div>

      {actionError && (
        <div className="mt-5 rounded-xl border border-red-500/50 bg-red-600/15 px-4 py-3 text-sm text-red-300">
          {actionError}
        </div>
      )}

      {/* Gigs */}
      <section className="mt-8">
        <h2 className="text-xl font-bold">
          🏆 เครดิตผลงาน ({gigList.length})
        </h2>
        <form
          onSubmit={handleAddGig}
          className="card mt-4 grid gap-3 p-5 md:grid-cols-5"
        >
          <input
            name="name"
            required
            maxLength={120}
            value={gigName}
            onChange={(e) => setGigName(e.target.value)}
            placeholder="ชื่องาน *"
            className="input md:col-span-2"
          />
          <input
            name="venue"
            maxLength={120}
            value={gigVenue}
            onChange={(e) => setGigVenue(e.target.value)}
            placeholder="สถานที่"
            className="input"
          />
          <select
            name="eventType"
            value={gigEventType}
            onChange={(e) => setGigEventType(e.target.value)}
            className="input"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input
            name="eventDate"
            type="date"
            value={gigEventDate}
            onChange={(e) => setGigEventDate(e.target.value)}
            className="input"
          />
          <button
            type="submit"
            disabled={gigBusy}
            className="btn md:col-span-5"
          >
            {gigBusy ? "กำลังเพิ่ม..." : "+ เพิ่มผลงาน"}
          </button>
        </form>
        <div className="mt-4 space-y-2">
          {loadingData && gigList.length === 0 ? (
            <div className="card p-6 text-center text-white/50">
              กำลังโหลดข้อมูล...
            </div>
          ) : (
            gigList.map((g) => (
              <div
                key={g.id}
                className="card flex items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <div className="font-semibold">{g.name}</div>
                  <div className="text-xs text-white/50">
                    {[g.eventType, g.venue, formatDate(g.eventDate)]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    · {g.stats.count} รีวิว
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyKey === `gig-${g.id}`}
                  onClick={() => handleDeleteGig(g.id, g.name)}
                  className="text-sm text-red-400 hover:text-red-300 hover:underline disabled:opacity-50"
                >
                  ลบ
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Reviews */}
      <section className="mt-12">
        <h2 className="text-xl font-bold">
          💬 รีวิวทั้งหมด ({allReviews.length})
        </h2>
        <div className="mt-4 space-y-3">
          {loadingData && allReviews.length === 0 ? (
            <div className="card p-6 text-center text-white/50">
              กำลังโหลดรีวิว...
            </div>
          ) : allReviews.length === 0 ? (
            <div className="card p-6 text-center text-white/50">
              ยังไม่มีรีวิว
            </div>
          ) : (
            allReviews.map((r) => (
              <div
                key={r.id}
                className={`card p-4 ${r.visible ? "" : "opacity-50"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">
                      {r.reviewerName}{" "}
                      <span className="text-xs text-white/50">
                        ({r.reviewerRole})
                      </span>
                    </div>
                    <div className="text-xs text-white/50">
                      {[r.eventName, formatDate(r.createdAt)]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                    <div className="mt-1 text-sm text-red-500">
                      ดนตรี {r.musicRating} · โชว์ {r.showRating} · ลิสต์เพลง{" "}
                      {r.setlistRating}
                    </div>
                  </div>
                  <div className="flex gap-4 text-sm">
                    <button
                      type="button"
                      disabled={busyKey === `toggle-${r.id}`}
                      onClick={() => handleToggleReview(r)}
                      className="text-white/90 hover:text-white hover:underline disabled:opacity-50"
                    >
                      {r.visible ? "ซ่อน" : "แสดง"}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `del-${r.id}`}
                      onClick={() => handleDeleteReview(r)}
                      className="text-red-400 hover:text-red-300 hover:underline disabled:opacity-50"
                    >
                      ลบ
                    </button>
                  </div>
                </div>
                {r.comment && (
                  <p className="mt-2 whitespace-pre-line text-sm text-white/80">
                    {r.comment}
                  </p>
                )}
                {r.imageUrl && (
                  <ReviewImage
                    src={r.imageUrl}
                    alt={`รูปภาพรีวิวจาก ${r.reviewerName}`}
                    compact
                  />
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
