"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Room, RoomWork } from "@/lib/rooms";
import { ROOM_STOP, STOPS, type Stop } from "@/lib/stops";
import { tap } from "@/lib/haptics";
import RoomArrows from "./RoomArrows";
import { TRIP_SECONDS, trip } from "./trip";
import { scrollAt, stopHeight, useStepScroll } from "./useStepScroll";

const RoomScene = dynamic(() => import("./RoomScene"), { ssr: false });
const RoomDetail = dynamic(() => import("./RoomDetail"), { ssr: false });

const NO_3D = "juliayoo:no-3d";
/** The visitor's own choice, if they've made one: "1" for 2D, "0" for 3D. */
const savedChoice = () => { try { return localStorage.getItem(NO_3D); } catch { return null; } };
const rememberNo3D = (on: boolean) => { try { localStorage.setItem(NO_3D, on ? "1" : "0"); } catch { /* private browsing */ } };

/** Whether to start in 2D unless the visitor has asked for 3D: less motion, data saving, or a low-memory device. */
function prefersLight() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory < 4);
}

/** Whether this device can show the 3D house at all. */
function canRun3D() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** The 3D / 2D switch, in the same place in both versions of the page. */
function ViewSwitch({ is3D, to3D, to2D }: { is3D: boolean; to3D: () => void; to2D: () => void }) {
  return (
    <div className="view-switch mono" role="group" aria-label="View">
      <button aria-pressed={is3D} onClick={() => { if (!is3D) { tap(); to3D(); } }}>3D</button>
      <button aria-pressed={!is3D} onClick={() => { if (is3D) { tap(); to2D(); } }}>2D</button>
    </div>
  );
}

function PanelText({ room, hovered, setHovered, onOpen }: { room: Room; hovered?: string | null; setHovered?: (s: string | null) => void; onOpen?: (slug: string) => void }) {
  return (
    <>
      <h2>{room.category}</h2>
      <WorkList works={room.works} hovered={hovered} setHovered={setHovered} onOpen={onOpen} />
    </>
  );
}

function WorkList({ works, hovered, setHovered, onOpen }: { works: RoomWork[]; hovered?: string | null; setHovered?: (s: string | null) => void; onOpen?: (slug: string) => void }) {
  return (
    <>
      <ul>
        {works.map((w) => (
          <li key={w.slug}>
            <Link
              href={w.href}
              onClick={(e) => {
                if (!onOpen || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onOpen(w.slug);
              }}
              data-hot={hovered === w.slug || undefined}
              onPointerEnter={() => setHovered?.(w.slug)}
              onPointerLeave={() => setHovered?.(null)}
              onFocus={() => setHovered?.(w.slug)}
              onBlur={() => setHovered?.(null)}
            >
              <span>{w.title}</span><small>{w.date}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** A category's overview: every work in it, one group per room. */
function CategoryText({ stop, rooms, hovered, setHovered, onOpen }: { stop: Extract<Stop, { kind: "category" }>; rooms: Room[]; hovered: string | null; setHovered: (s: string | null) => void; onOpen: (slug: string) => void }) {
  return (
    <>
      <h2>{stop.category}</h2>
      {stop.rooms.map((id) => (
        <div key={id} className="room-group">
          <WorkList works={rooms.find((x) => x.id === id)!.works} hovered={hovered} setHovered={setHovered} onOpen={onOpen} />
        </div>
      ))}
    </>
  );
}

export default function RoomsExperience({ rooms }: { rooms: Room[] }) {
  const [mode, setMode] = useState<"checking" | "static" | "3d">("checking");
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const onReady = useCallback(() => setReady(true), []);
  const [loaded, setLoaded] = useState(0);
  const onProgress = useCallback((n: number) => setLoaded(n), []);
  const [can3D, setCan3D] = useState(false);
  const leave3D = useCallback(() => { rememberNo3D(true); setMode("static"); window.scrollTo({ top: 0 }); }, []);
  const enter3D = useCallback(() => { rememberNo3D(false); setReady(false); setLoaded(0); setMode("3d"); window.scrollTo({ top: 0 }); }, []);
  const [selected, setSelected] = useState<RoomWork | null>(null);
  const [shown, setShown] = useState<RoomWork | null>(null); // stays mounted while the panel slides away
  const homeTitle = useRef("");
  const returnTo = useRef<number | null>(null); // where the page was when a work opened
  const pathname = usePathname();

  const findWork = useCallback((slug: string) => rooms.flatMap((r) => r.works).find((w) => w.slug === slug) ?? null, [rooms]);

  const openWork = useCallback((slug: string) => {
    const work = findWork(slug);
    if (!work) return;
    tap();
    setHovered(null);
    document.body.style.cursor = "";
    returnTo.current = window.scrollY;
    window.history.pushState(null, "", work.href);
    setSelected(work);
    setShown(work);
  }, [findWork]);

  const closeWork = useCallback(() => window.history.back(), []);

  // The browser's back and forward buttons zoom out of and into works too.
  useEffect(() => {
    const onPop = () => {
      const work = rooms.flatMap((r) => r.works).find((w) => w.href === window.location.pathname) ?? null;
      setSelected(work);
      if (work) setShown(work);
      // Closing a work goes back to the room it was opened from. Without this, an address that came from a menu
      // link (/#objects) would make the browser jump to that link's stop instead.
      const top = returnTo.current;
      if (!work && top !== null) {
        returnTo.current = null;
        window.scrollTo({ top, behavior: "instant" });
        requestAnimationFrame(() => window.scrollTo({ top, behavior: "instant" }));
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [rooms]);

  // Header links back to the home page close the open work.
  useEffect(() => { if (pathname === "/") setSelected(null); }, [pathname]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector(".lightbox")) closeWork(); };
    homeTitle.current = document.title;
    document.title = `${selected.title} — Julia Yoo`;
    document.documentElement.classList.add("room-detail-open");
    window.addEventListener("keydown", onKey);
    return () => {
      document.title = homeTitle.current;
      document.documentElement.classList.remove("room-detail-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [selected, closeWork]);

  // The page swaps to its Cargo-style home whenever the 3D house isn't shown.
  useEffect(() => {
    document.documentElement.classList.toggle("no-3d", mode === "static");
    return () => document.documentElement.classList.remove("no-3d");
  }, [mode]);

  useEffect(() => {
    const ok = canRun3D();
    setCan3D(ok);
    const choice = savedChoice();
    setMode(ok && (choice === "0" || (choice !== "1" && !prefersLight())) ? "3d" : "static");
  }, []);

  useEffect(() => {
    if (mode !== "3d") return;
    const update = () => {
      if (!track.current) return;
      const p = scrollAt(track.current);
      // During a direct trip the trip itself says where we are.
      if (!trip.current) {
        progress.current = Math.max(0, Math.min(STOPS.length, p));
        setIndex(Math.round(progress.current));
      }
      // The header turns light over the dark stage, until the About page scrolls up under it.
      document.documentElement.classList.toggle("on-stage", p < STOPS.length + 0.95);
      document.documentElement.classList.toggle("on-plan", p < 0.5);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update); window.removeEventListener("resize", update);
      trip.current = null;
      document.documentElement.classList.remove("on-stage", "on-plan");
    };
  }, [mode]);

  // Arriving back on a work's address (browser Back from About, say) reopens it in its room.
  useEffect(() => {
    if (mode !== "3d" || !track.current) return;
    const room = rooms.find((r) => r.works.some((w) => w.href === window.location.pathname));
    if (!room) return;
    const work = room.works.find((w) => w.href === window.location.pathname)!;
    const top = track.current.getBoundingClientRect().top + window.scrollY + ROOM_STOP[room.id] * stopHeight(track.current);
    window.scrollTo({ top, behavior: "instant" });
    setSelected(work);
    setShown(work);
  }, [mode, rooms]);

  const goTo = useCallback((i: number) => {
    if (!track.current) return;
    const top = track.current.getBoundingClientRect().top + window.scrollY + i * stopHeight(track.current);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = Math.round(progress.current);
    if (trip.current) return;
    if (from === i) { window.scrollTo({ top, behavior: calm ? "instant" : "smooth" }); return; }
    tap();
    // Every arrow and click moves the same way: put the page there at once, and move the camera straight across.
    if (!calm) {
      trip.current = { from, to: i, t: 0 };
      const began = performance.now();
      const step = (now: number) => {
        const t = trip.current;
        if (!t) return;
        t.t = Math.min(1, Math.max(0, (now - began) / 1000 / TRIP_SECONDS));
        if (t.t < 1) { progress.current = t.t < 0.5 ? from : i; requestAnimationFrame(step); return; }
        progress.current = i;
        trip.current = null;
        tap("soft");
        window.dispatchEvent(new Event("scroll")); // catch up with anywhere the visitor scrolled meanwhile
      };
      requestAnimationFrame(step);
      setIndex(i);
    }
    window.scrollTo({ top, behavior: "instant" });
  }, []);

  // A tapped work's label has no pointer to leave it on touch screens, so it goes when the room changes.
  useEffect(() => setHovered(null), [index]);

  useStepScroll({ active: mode === "3d", track, goTo, blocked: !ready || !!selected });

  // Without 3D the page shows the Cargo-style home (CargoHome) instead; this only offers the switch back.
  if (mode === "static") {
    return can3D ? <ViewSwitch is3D={false} to3D={enter3D} to2D={leave3D} /> : null;
  }

  const stop = index > 0 ? STOPS[index - 1] : null;
  const room = stop?.kind === "room" ? rooms.find((r) => r.id === stop.id) ?? null : null;

  return (
    <div className="rooms-track" ref={track}>
      <div className="rooms-stage">
        {mode === "3d" && <RoomScene rooms={rooms} progress={progress} hovered={hovered} setHovered={setHovered} goTo={goTo} onReady={onReady} onProgress={onProgress} selected={selected?.slug ?? null} onOpen={openWork} />}
        <div className={`rooms-loading${ready ? " done" : ""}`} aria-hidden={ready} role="status">
          <div className="loading-bar"><span style={{ transform: `scaleX(${Math.max(0.04, loaded / 100)})` }} /></div>
          <p className="loading-note mono">{mode === "3d" ? `Building the house · ${Math.round(loaded)}%` : "Loading…"}</p>
        </div>

        <aside className={`room-panel floating${stop && !selected ? " open" : ""}`} aria-hidden={!stop || !!selected}>
          {stop && (
            <div key={stop.anchor} className="panel-in">
              {room ? <PanelText room={room} hovered={hovered} setHovered={setHovered} onOpen={openWork} />
                : stop.kind === "category" && <CategoryText stop={stop} rooms={rooms} hovered={hovered} setHovered={setHovered} onOpen={openWork} />}
            </div>
          )}
        </aside>
        {room?.caption && !selected && <span className="room-caption floating">{room.caption}</span>}
        {ready && index === 0 && <p className="plan-hint"><span className="for-mouse">Scroll, or click a room</span><span className="for-touch">Scroll, or tap a room</span></p>}
        {ready && index > 0 && !selected && <RoomArrows index={index} goTo={goTo} />}
        {mode === "3d" && !selected && <ViewSwitch is3D to3D={enter3D} to2D={leave3D} />}
        {shown?.photo && (
          <div className={`room-detail-photo${selected ? " open" : ""}`}>
            {/* Plain img: some of these are animated GIFs. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shown.photo} alt={shown.title} />
          </div>
        )}
        <section
          className={`room-detail${selected ? " open" : ""}`}
          aria-hidden={!selected}
          aria-label={shown?.title}
          onTransitionEnd={(e) => { if (e.target === e.currentTarget && !selected) setShown(null); }}
        >
          {shown && <RoomDetail key={shown.slug} slug={shown.slug} onBack={closeWork} />}
        </section>
      </div>
      <div id="floorplan" className="room-stop" />
      {STOPS.map((s) => <div key={s.anchor} id={s.anchor} className="room-stop" />)}
    </div>
  );
}
