"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/lib/content";
import { SocialIcon } from "./Icons";

const LINKS = [
  { href: "/#professional", label: "Professional" },
  { href: "/#objects", label: "Objects" },
  { href: "/#video", label: "Video" },
  { href: "/#about", label: "About" },
  { href: "/#cv", label: "CV" },
];

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const home = path === "/";

  // The phone menu closes with Escape, or a tap anywhere outside it.
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [open]);

  return (
    <header ref={header} className={`site-header${home ? " overlay" : ""}${open ? " menu-open" : ""}`}>
      <Link href="/" className="brand" aria-label="Julia Yoo, home" onClick={() => setOpen(false)}>JULIA YOO</Link>
      <button className="nav-toggle mono" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="site-nav" className={`nav mono${open ? " open" : ""}`} aria-label="Main">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        <span className="socials">
          {SITE.socials.map((s) => (
            <a key={s.label} href={s.url} target="_blank" rel="noreferrer" aria-label={s.label}>
              <SocialIcon name={s.label} />
            </a>
          ))}
        </span>
      </nav>
    </header>
  );
}
