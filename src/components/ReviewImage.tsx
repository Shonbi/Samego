"use client";

import { useEffect, useState } from "react";

export function ReviewImage({
  src,
  alt,
  compact = false,
}: {
  src: string;
  alt: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`group relative mt-3 block overflow-hidden rounded-xl border border-white/10 bg-black/50 transition hover:border-red-500/60 focus:outline-none focus:ring-2 focus:ring-red-500/60 ${
          compact ? "max-w-[180px]" : "max-w-full sm:max-w-md"
        }`}
        aria-label="เปิดดูรูปขนาดเต็ม"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={`w-full object-cover transition duration-300 group-hover:scale-[1.02] ${
            compact ? "max-h-28" : "max-h-80"
          }`}
        />
        <span className="pointer-events-none absolute bottom-2 right-2 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 text-[11px] text-white/90 opacity-0 backdrop-blur transition-opacity duration-200 group-hover:opacity-100">
          ดูรูปเต็ม
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="ปิดรูปภาพ"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/70 text-xl text-white transition hover:border-red-500 hover:bg-red-600/80"
          >
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in max-h-[90vh] max-w-[92vw] rounded-xl border border-white/15 object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
}
