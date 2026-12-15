"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/lib/content";
import { LABS } from "@/lib/labs";
import { SocialIcon } from "./Icons";

// One tab per lab, then About and CV.
const LINKS = [
  ...LABS.map((l) => ({ href: `/${l.slug}`, label: l.name })),
  { href: "/about", label: "About" },
  { href: "/cv", label: "CV" },
];

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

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

  // On the About page the CV follows the bio. Once it reaches the top half of the screen, the menu marks CV instead of About.
  const [atCv, setAtCv] = useState(false);
  useEffect(() => {
    if (!path.startsWith("/about")) { setAtCv(false); return; }
    const check = () => {
      const cv = document.getElementById("cv");
      setAtCv(!!cv && cv.getBoundingClientRect().top < window.innerHeight * 0.5);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, [path]);
  const current = (href: string) =>
    href === "/cv" ? path.startsWith("/cv") || atCv : href === "/about" ? path.startsWith("/about") && !atCv : path.startsWith(href);

  return (
    <header ref={header} className={`site-header${open ? " menu-open" : ""}`}>
      <Link href="/" className="brand" aria-label="Julia Yoo, home" onClick={() => setOpen(false)}>JULIA YOO</Link>
      <button className="nav-toggle mono" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="site-nav" className={`nav mono${open ? " open" : ""}`} aria-label="Main">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={current(l.href) ? "page" : undefined} onClick={() => setOpen(false)}>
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
