"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Click any image inside to open it full-screen (replaces Cargo's quick view), with its photo credit if it has one. */
export default function Lightbox({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState<{ src: string; credit?: string } | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t.tagName !== "IMG" || !t.closest(".body-col, .c-zoom, .c-strip") || t.closest("a")) return;
        const img = t as HTMLImageElement;
        setOpen({ src: img.dataset.full || img.currentSrc, credit: img.dataset.credit || undefined });
      }}
    >
      {children}
      {/* Attached to the page itself, so it covers the header too, even from inside the 3D house. */}
      {open && createPortal(
        <div className="lightbox" role="dialog" aria-label="Image viewer" onClick={() => setOpen(null)}>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.src} alt={open.credit ?? ""} />
            {open.credit && <figcaption className="mono">{open.credit}</figcaption>}
          </figure>
        </div>,
        document.body,
      )}
    </div>
  );
}
