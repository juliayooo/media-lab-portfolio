"use client";
import { useEffect, useRef, type RefObject } from "react";
import { tapOnLift } from "@/lib/haptics";
import { STOPS } from "@/lib/stops";
import { pull, trip } from "./trip";

const LAST = STOPS.length;
const WHEEL_PUSH = 140; // how much scrolling it takes to leave a stop: a firm swipe, or two notches of a mouse wheel
const TOUCH_PUSH = 56; // the same for a finger, in pixels
const QUIET = 160; // ms without wheel events that mean a swipe, and its coasting, is over
const FORGET = 500; // ms after which a half-hearted push is forgotten

/** The height of one stop. The stops are sized in CSS, so measure one rather than trust the window's height. */
export const stopHeight = (track: HTMLElement) => (track.firstElementChild as HTMLElement).clientHeight || window.innerHeight;
export const scrollAt = (track: HTMLElement) => -track.getBoundingClientRect().top / stopHeight(track);

/** Whether something under the pointer (a long list in the panel) should scroll itself first. */
function scrollsItself(target: EventTarget | null, dy: number) {
  const panel = target instanceof Element ? target.closest(".room-panel") : null;
  if (!panel || panel.scrollHeight <= panel.clientHeight + 1) return false;
  return dy > 0 ? panel.scrollTop + panel.clientHeight < panel.scrollHeight - 1 : panel.scrollTop > 1;
}
const elsewhere = (target: EventTarget | null) => target instanceof Element && !!target.closest(".room-detail, .lightbox, .nav.open");

/**
 * Scrolling through the rooms moves one whole stop at a time. A push first leans the view a little and meets some
 * resistance; past a point it goes to the next stop. The page never rests between two. Past the last room it scrolls freely.
 */
export function useStepScroll({ active, track, goTo, blocked }: { active: boolean; track: RefObject<HTMLDivElement | null>; goTo: (i: number) => void; blocked: boolean }) {
  const stop = useRef(blocked);
  useEffect(() => { stop.current = blocked; }, [blocked]);

  useEffect(() => {
    if (!active) return;
    let pushed = 0, coasting = false, lastWheel = 0, lastSize = 0;
    let forget = 0, rest = 0;
    let touch: { x: number; y: number; used: boolean; vertical: boolean | null } | null = null;

    const relax = () => { pushed = 0; pull.target = 0; };
    const here = () => scrollAt(track.current!);
    const step = (dir: 1 | -1) => {
      const to = Math.round(here()) + dir;
      relax();
      if (to >= 0 && to <= LAST) goTo(to);
    };
    /** Whether this movement belongs to the rooms: not below them, nor leaving the last one for the page underneath. */
    const ours = (p: number, dy: number) => p < LAST - 0.002 || (p < LAST + 0.002 && dy < 0);
    const lean = (amount: number, p: number) => {
      const end = (p < 0.5 && amount < 0) || (p > LAST - 0.5 && amount > 0);
      // Stretches easily at first, then less and less.
      pull.target = end ? 0 : Math.sign(amount) * (1 - Math.exp(-1.8 * Math.min(1, Math.abs(amount))));
      if (pull.target) pull.last = pull.target;
    };

    const onWheel = (e: WheelEvent) => {
      if (!track.current || e.ctrlKey || stop.current || elsewhere(e.target)) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (Math.abs(dy) < Math.abs(e.deltaX)) return;
      const p = here(), now = performance.now();
      const gap = now - lastWheel, size = Math.abs(dy);
      const flick = gap > QUIET || (size > 30 && size > lastSize * 1.6);
      lastWheel = now; lastSize = size;

      if (trip.current) { e.preventDefault(); coasting = true; return; }
      if (p > LAST + 0.002) {
        // Coming back up from About: stop at the last room rather than run on past it.
        if (dy < 0 && p * stopHeight(track.current) + dy < LAST * stopHeight(track.current)) { e.preventDefault(); coasting = true; goTo(LAST); }
        return;
      }
      if (coasting && !flick) { e.preventDefault(); return; }
      coasting = false;
      if (!ours(p, dy) || scrollsItself(e.target, dy)) return;
      e.preventDefault();
      if (Math.sign(dy) !== Math.sign(pushed)) pushed = 0;
      pushed += dy;
      lean(pushed / WHEEL_PUSH, p);
      window.clearTimeout(forget);
      if (Math.abs(pushed) >= WHEEL_PUSH) { coasting = true; step(pushed > 0 ? 1 : -1); } else forget = window.setTimeout(relax, FORGET);
    };

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      touch = e.touches.length === 1 && !elsewhere(e.target) ? { x: t.clientX, y: t.clientY, used: false, vertical: null } : null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touch || !track.current || stop.current) return;
      const dy = touch.y - e.touches[0].clientY, dx = touch.x - e.touches[0].clientX;
      if (touch.used) { if (e.cancelable) e.preventDefault(); return; }
      if (touch.vertical === null) {
        if (Math.hypot(dx, dy) < 6) return;
        touch.vertical = Math.abs(dy) > Math.abs(dx) && (!!trip.current || (ours(here(), dy) && !scrollsItself(e.target, dy)));
      }
      if (!touch.vertical) return;
      if (e.cancelable) e.preventDefault();
      if (trip.current) { touch.used = true; return; }
      lean(dy / TOUCH_PUSH, here());
      if (Math.abs(dy) >= TOUCH_PUSH) { touch.used = true; step(dy > 0 ? 1 : -1); }
    };
    const onTouchEnd = () => { if (touch?.used) tapOnLift(); touch = null; relax(); settle(); };

    const onKey = (e: KeyboardEvent) => {
      if (!track.current || stop.current || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const on = e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]");
      if (on || (e.key === " " && e.target instanceof Element && e.target.closest("button, a"))) return;
      const dir = ["ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey) ? 1 : ["ArrowUp", "PageUp"].includes(e.key) || e.key === " " ? -1 : 0;
      if (!dir || !(trip.current || ours(here(), dir))) return;
      e.preventDefault();
      if (!trip.current && !e.repeat) step(dir);
    };

    // However else the page got between two stops (the scrollbar, a resized window), it comes to rest on the nearer one.
    const settle = () => {
      window.clearTimeout(rest);
      rest = window.setTimeout(() => {
        if (!track.current || trip.current || touch || stop.current) return;
        const p = here();
        if (p < LAST && Math.abs(p - Math.round(p)) > 0.002) goTo(Math.round(p));
      }, 160);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", settle, { passive: true });
    window.addEventListener("resize", settle);
    settle();
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", settle);
      window.removeEventListener("resize", settle);
      window.clearTimeout(forget); window.clearTimeout(rest);
      relax();
    };
  }, [active, track, goTo]);
}
