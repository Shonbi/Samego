"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ALLOWED_IMAGE_TYPES,
  CATEGORIES,
  MAX_IMAGE_BYTES,
  ROLES,
  fetchPublicGigs,
  submitReview,
  type Gig,
} from "@/lib/stats";
import { isSupabaseConfigured } from "@/lib/supabase";

const LABELS = ["", "ต้องปรับปรุง", "พอใช้", "ดี", "ดีมาก", "ยอดเยี่ยม"];

function RoleDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, ROLES.indexOf(value as (typeof ROLES)[number])),
  );
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function selectRole(role: string) {
    onChange(role);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIndex((i) => (i + 1) % ROLES.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setActiveIndex((i) => (i - 1 + ROLES.length) % ROLES.length);
      }
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      selectRole(ROLES[activeIndex]);
    }
  }

  return (
    <div ref={wrapRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setActiveIndex(
            Math.max(0, ROLES.indexOf(value as (typeof ROLES)[number])),
          );
          setOpen((v) => !v);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-[0.65rem] text-left text-white transition-all duration-200 outline-none ${
          open
            ? "border-red-500 bg-white/[0.08] shadow-[0_0_0_3px_rgba(239,68,68,0.25)]"
            : "border-white/15 bg-white/[0.06] hover:border-white/30 hover:bg-white/[0.09]"
        }`}
      >
        <span className="truncate">{value}</span>
        <svg
          className={`h-4 w-4 shrink-0 text-red-400 transition-transform duration-200 ease-out ${
            open ? "rotate-180" : "rotate-0"
          }`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 7.5L10 12.5L15 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <ul
        role="listbox"
        aria-label="บทบาทในงาน"
        className={`absolute left-0 right-0 z-30 mt-2 origin-top overflow-hidden rounded-xl border border-white/15 bg-[#0e0e0e]/95 p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-all duration-200 ease-out ${
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-1.5 scale-[0.98] opacity-0"
        }`}
      >
        {ROLES.map((r, idx) => {
          const selected = r === value;
          const active = open && idx === activeIndex;
          return (
            <li
              key={r}
              role="option"
              aria-selected={selected}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => selectRole(r)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-all duration-150 ${
                selected
                  ? "bg-red-600/20 font-semibold text-white"
                  : active
                    ? "bg-white/10 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-all duration-150 ${
                    selected
                      ? "scale-100 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"
                      : "scale-75 bg-white/20"
                  }`}
                />
                {r}
              </span>
              {selected && (
                <svg
                  className="h-4 w-4 shrink-0 text-red-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 10.5L8.5 14L15 7"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StarInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          aria-label={`${n} ดาว`}
          className={`text-4xl leading-none transition-all duration-150 hover:scale-125 active:scale-95 ${
            n <= shown
              ? "text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]"
              : "text-white/20"
          }`}
        >
          ★
        </button>
      ))}
      <span className="ml-3 text-sm text-white/60">{LABELS[shown]}</span>
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ReviewForm() {
  const [ratings, setRatings] = useState<Record<string, number>>({
    musicRating: 0,
    showRating: 0,
    setlistRating: 0,
  });
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [selectedGigId, setSelectedGigId] = useState<string>("");
  const [eventName, setEventName] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerRole, setReviewerRole] = useState<string>(ROLES[0]);
  const [comment, setComment] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    fetchPublicGigs()
      .then((list) => {
        if (!cancelled) setGigs(list);
      })
      .catch(() => {
        // Optional helper dropdown; ignore fetch error
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function handleGigChange(value: string) {
    setSelectedGigId(value);
    if (!value) return;
    const picked = gigs.find((g) => String(g.id) === value);
    if (picked) {
      setEventName(picked.name);
    }
  }

  function handleSelectImage(file: File | null) {
    setError("");
    if (!file) {
      setImageFile(null);
      setImagePreview("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (
      !ALLOWED_IMAGE_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_TYPES)[number],
      )
    ) {
      setError("รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WebP เท่านั้น");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("ขนาดรูปภาพต้องไม่เกิน 5 MB");
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!isSupabaseConfigured) {
      setError("ยังไม่ได้ตั้งค่าฐานข้อมูล Supabase");
      return;
    }
    if (Object.values(ratings).some((v) => v === 0)) {
      setError("กรุณาให้คะแนนให้ครบทั้ง 3 หัวข้อ");
      return;
    }
    if (!reviewerName.trim()) {
      setError("กรุณากรอกชื่อของคุณ");
      return;
    }
    setBusy(true);
    try {
      const gigId = selectedGigId ? Number(selectedGigId) : null;
      await submitReview({
        musicRating: ratings.musicRating,
        showRating: ratings.showRating,
        setlistRating: ratings.setlistRating,
        eventName,
        gigId,
        reviewerName,
        reviewerRole,
        comment,
        imageFile,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="animate-fade-up card mt-8 p-10 text-center">
        <div className="text-5xl">🙏</div>
        <h2 className="mt-4 text-2xl font-bold">ขอบคุณสำหรับรีวิว!</h2>
        <p className="mt-2 text-white/60">
          รีวิวของคุณถูกบันทึกเป็นเครดิตให้วง Samego เรียบร้อยแล้ว
        </p>
        <Link href="/#reviews" className="btn mt-6">
          ดูรีวิวทั้งหมด
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-6">
      <div
        className="animate-fade-up card space-y-5 p-6"
        style={{ animationDelay: "140ms" }}
      >
        {CATEGORIES.map((c) => (
          <div key={c.field}>
            <div className="font-semibold">
              {c.icon} {c.label}
            </div>
            <div className="mb-2 text-xs text-white/50">{c.desc}</div>
            <StarInput
              value={ratings[c.field]}
              onChange={(v) => setRatings((r) => ({ ...r, [c.field]: v }))}
            />
          </div>
        ))}
      </div>

      <div
        className="animate-fade-up card space-y-4 p-6"
        style={{ animationDelay: "220ms" }}
      >
        {gigs.length > 0 && (
          <div>
            <label className="mb-1 block text-sm text-white/70">
              เลือกจากงานในเครดิต (ไม่บังคับ)
            </label>
            <select
              className="input"
              value={selectedGigId}
              onChange={(e) => handleGigChange(e.target.value)}
            >
              <option value="">— พิมพ์ชื่องานเอง —</option>
              {gigs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                  {g.venue ? ` · ${g.venue}` : ""}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm text-white/70">
            ชื่องาน / สถานที่ (ไม่บังคับ)
          </label>
          <input
            className="input"
            maxLength={120}
            value={eventName}
            onChange={(e) => {
              setEventName(e.target.value);
              if (selectedGigId) setSelectedGigId("");
            }}
            placeholder="เช่น งานแต่งคุณเอและคุณบี"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-white/70">
              ชื่อของคุณ *
            </label>
            <input
              className="input"
              maxLength={80}
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="ชื่อ / ชื่อเล่น"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-white/70">
              บทบาทในงาน
            </label>
            <RoleDropdown value={reviewerRole} onChange={setReviewerRole} />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm text-white/70">
            ความคิดเห็น (ไม่บังคับ)
          </label>
          <textarea
            className="input min-h-32"
            maxLength={1500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="เล่าประสบการณ์ที่ได้ดูหรือได้ร่วมงานกับ Samego..."
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm text-white/70">
            รูปภาพประกอบรีวิว (ไม่บังคับ)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleSelectImage(e.target.files?.[0] ?? null)}
            className="sr-only"
          />

          {!imagePreview ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleSelectImage(e.dataTransfer.files?.[0] ?? null);
              }}
              className={`group flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-all duration-200 ${
                dragging
                  ? "border-red-500 bg-red-600/15 shadow-[0_0_0_3px_rgba(239,68,68,0.2)]"
                  : "border-white/20 bg-white/[0.03] hover:border-red-500/60 hover:bg-white/[0.06]"
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/50 text-red-400 transition-transform duration-200 group-hover:scale-105 group-hover:border-red-500/50">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="M21 15l-5-5L5 21" />
                </svg>
              </span>
              <span className="text-sm font-medium text-white/90">
                คลิกเพื่อเลือกรูป หรือลากรูปมาวางที่นี่
              </span>
              <span className="text-xs text-white/45">
                รองรับ JPG, PNG, WebP · ขนาดไม่เกิน 5 MB
              </span>
            </button>
          ) : (
            <div className="overflow-hidden rounded-xl border border-white/15 bg-black/50 p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="ตัวอย่างรูปภาพรีวิว"
                  className="h-36 w-full rounded-lg border border-white/10 object-cover sm:h-24 sm:w-32"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">
                    {imageFile?.name}
                  </div>
                  <div className="mt-0.5 text-xs text-white/50">
                    {imageFile ? formatFileSize(imageFile.size) : ""}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/90 transition hover:border-white/40 hover:bg-white/10"
                    >
                      เปลี่ยนรูป
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectImage(null)}
                      className="rounded-full border border-red-500/40 bg-red-600/15 px-3 py-1 text-xs text-red-300 transition hover:bg-red-600/30"
                    >
                      ลบรูป
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/50 bg-red-600/15 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}
      <button type="submit" disabled={busy} className="btn w-full">
        {busy ? "กำลังส่ง..." : "ส่งรีวิว"}
      </button>
    </form>
  );
}
