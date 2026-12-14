"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const key = (path: string) => `scroll:${path}`;

/**
 * Keeps each page's scroll position for the visit. Leaving a page (a link click or the back/forward buttons)
 * saves where it was; coming back with back/forward returns there, and so does reaching a lab page by any link
 * (e.g. "← Tangible Media" from a project). Opening a project with a link still starts at its top.
 */
export default function ScrollMemory({ indexPaths }: { indexPaths: string[] }) {
  const pathname = usePathname();
  const shown = useRef(pathname);
  const popped = useRef(false);

  useEffect(() => {
    const save = () => sessionStorage.setItem(key(shown.current), String(window.scrollY));
    // Capture phase, so this runs before Next.js handles the click and scrolls the new page to the top.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (a && a.getAttribute("href")?.startsWith("/")) save();
    };
    // The address has changed by now, but the old page is still on screen at its old position.
    const onPop = () => { save(); popped.current = true; };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("pagehide", save);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pagehide", save);
    };
  }, []);

  useEffect(() => {
    shown.current = pathname;
    const pop = popped.current;
    popped.current = false;
    if (pathname === "/" || !(pop || indexPaths.includes(pathname))) return;
    const top = Number(sessionStorage.getItem(key(pathname)));
    if (!top) return;

    // Images may still be loading, so keep trying for a moment; stop as soon as the visitor scrolls themselves.
    let frame = 0, tries = 0, stopped = false;
    const stop = () => { stopped = true; };
    const opts = { passive: true, once: true } as const;
    window.addEventListener("wheel", stop, opts);
    window.addEventListener("touchstart", stop, opts);
    window.addEventListener("keydown", stop, opts);
    const step = () => {
      if (stopped) return;
      window.scrollTo({ top, behavior: "instant" });
      if (Math.abs(window.scrollY - top) > 2 && ++tries < 90) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [pathname, indexPaths.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
