"use client";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, RoundedBox, useGLTF, useProgress, useTexture } from "@react-three/drei";
import * as THREE from "three";
import * as S from "./surfaces";
import * as T from "./textures";
import type { Room, RoomId } from "@/lib/rooms";
import { OVERVIEW_OF, ROOM_NAMES, ROOM_STOP, STOPS } from "@/lib/stops";
import { HotCtx, Paint } from "./paint";
import { pull, trip } from "./trip";
import { Bed, Breadboards, Heart, Landline, Laptop } from "./models";

// All positions are Julia's Rhino inches (x, height, -y).
type V3 = [number, number, number];
/** Each room's scroll stop. Objects and Video also have an overview stop that shows all their rooms at once. */
const ROOM_INDEX = ROOM_STOP;
/**
 * A stack of open-fronted rooms, floating one storey above another like a dollhouse with no slabs. Professional at the top, Objects (Halmoni,
 * Bedroom) in the middle, Video (Film, Installations) on the ground floor. Rooms are modelled side by side in Rhino;
 * this moves each onto its storey, centred above the others.
 */
const STOREY = 112; // floor to floor: 74" walls, then open air before the room above
const OFFSET: Record<RoomId, V3> = {
  professional: [339.5, STOREY * 2, 0],
  sculptural: [49.4, STOREY, 0], bedroom: [11.4, STOREY, 0], // the bedroom's walls came in 38": it moves up against Halmoni
  video: [-231, 0, 0], installations: [-231, 0, 0],
};
type Look = { wall: "plaster" | "studio" | "dark"; floor?: { tex: "workbench" | "hardwood" | "carpet"; tile: number } };
/** Each room's surfaces: a sunny office, a bedroom, and two black-box theatres. */
const LOOK: Record<RoomId, Look> = {
  professional: { wall: "plaster" },
  sculptural: { wall: "plaster" },
  bedroom: { wall: "plaster", floor: { tex: "hardwood", tile: 48 } },
  video: { wall: "dark", floor: { tex: "carpet", tile: 24 } },
  installations: { wall: "dark", floor: { tex: "carpet", tile: 24 } },
};
const surfaceMap = (tex: NonNullable<Look["floor"]>["tex"]) => (tex === "workbench" ? S.workbench() : tex === "hardwood" ? S.hardwood() : T.carpet());

// The Objects rooms are trimmed at the front, where they were only empty floor.
const FRONT: Record<RoomId, number> = { professional: 101.5, sculptural: 70, bedroom: 70, video: 101.5, installations: 101.5 };

const smooth = (t: number) => { const x = THREE.MathUtils.clamp(t, 0, 1); return x * x * (3 - 2 * x); };
/** Eases in, overshoots by a few percent, and comes to rest exactly at 1. */
const springy = (t: number) => { const s = smooth(Math.min(1, t / 0.72)); return t < 0.45 ? s : s + 0.055 * Math.sin(Math.PI * ((t - 0.45) / 0.55)) ** 2; };
/** Scrolling rests on each room, then moves quickly between them. */
/** Where the camera rests for the floorplan and each room: centre, viewing direction and half-size to fit. */
type View = { c: number[]; dir: number[]; hw: number; hh: number };
const ROOM_VIEWS: Record<RoomId, View> = {
  professional: { c: [207.5, 22 + STOREY * 2, 23], dir: [-0.12, 0.62, 1], hw: 128, hh: 92 },
  sculptural: { c: [102.4, 18 + STOREY, 8], dir: [0.1, 0.55, 1], hw: 94, hh: 66 },
  bedroom: { c: [271.6, 22 + STOREY, 8], dir: [0.06, 0.55, 1], hw: 117, hh: 70 },
  video: { c: [131, 28, 28], dir: [0.12, 0.26, 1], hw: 88, hh: 66 },
  installations: { c: [285, 30, -2], dir: [0.08, 0.2, 1], hw: 100, hh: 54 },
};
const CATEGORY_VIEWS: Record<string, View> = {
  Objects: { c: [207.5, 18 + STOREY, 8], dir: [0.1, 0.7, 1], hw: 220, hh: 110 },
  Video: { c: [207.5, 24, 22], dir: [0.1, 0.42, 1], hw: 192, hh: 86 },
};
/** Stands back a little, so the arrows sit on the grass around a room rather than on it.
 *  Portrait phones are short of width, not height, so there a room may come right up to the arrows. */
const withMargin = (v: View, narrow: boolean): View => ({ ...v, hw: v.hw * (narrow ? 0.98 : 1.22), hh: v.hh * 1.22 });
/** Where the camera rests for the floorplan and each stop: centre, viewing direction and half-size to fit. */
const VIEWS = (side: number, bottom: number, narrow = false) => [
  { c: [207.5, 131, 20], dir: [0, 0.06, 1], hw: 262, hh: 224, s: 0, b: 0 },
  ...STOPS.map((stop) => ({ ...(stop.kind === "room" ? withMargin(ROOM_VIEWS[stop.id], narrow) : CATEGORY_VIEWS[stop.category]), s: side, b: bottom })),
];
const views = VIEWS(0, 0).length;
const PLAN_FOV = 4, ROOM_FOV = 24;
const settle = (t: number) => smooth((t - 0.18) / 0.64);
/** How close scroll position p is to stop k, 0 to 1. During a direct trip only its two ends count. */
const near = (p: number, k: number) => {
  const go = trip.current;
  if (go) { const e = smooth(go.t); return k === go.from ? 1 - e : k === go.to ? e : 0; }
  return 1 - settle(Math.min(Math.abs(p - k), 1));
};
// Stop index of the overview that also shows each room.
const OVERVIEW_AT: Record<number, number | undefined> = Object.fromEntries(Object.entries(OVERVIEW_OF).map(([r, o]) => [ROOM_STOP[r as RoomId], o]));
/** How present a room is at scroll position p: 1 in the room, its category's overview or the whole-house view, 0 elsewhere. */
const weight = (p: number, k: number) => Math.min(1, near(p, k) + near(p, 0) + (OVERVIEW_AT[k] ? near(p, OVERVIEW_AT[k]!) : 0));

/** What the camera frames when a work is opened. `face` is the side to look at it from. */
type Frame = { center: THREE.Vector3; radius: number; face?: THREE.Vector3; group?: THREE.Object3D };
const FOCUS_LAYER = 1;

type Shared = {
  progress: React.MutableRefObject<number>;
  hovered: string | null;
  setHovered: (slug: string | null) => void;
  open: (slug: string) => void;
  selected: React.MutableRefObject<string | null>;
  spot: React.MutableRefObject<string | null>;
  /** The object under the mouse, so only its tag shows when a project is on several objects. */
  pointed: React.MutableRefObject<string | null>;
  frames: React.MutableRefObject<Map<string, () => Frame>>;
  whiteOut: React.MutableRefObject<{ amount: number; group: THREE.Object3D | null }>;
  goTo: (index: number) => void;
  pointerType: React.MutableRefObject<string>;
  titles: Record<string, { title: string; date: string }>;
};
const Ctx = createContext<Shared | null>(null);
const useShared = () => useContext(Ctx)!;

/**
 * A clickable work. Works only respond while you're in their room.
 * A project shown on several objects gives each extra object a `spot`, so the camera zooms to the one clicked.
 */
type WorkProps = { slug: string; spot?: string; room: RoomId; tag: V3; frame?: [number, number, number, number]; face?: V3; children: React.ReactNode };
/** Outside the house (a still of a room on its own) a work is just its objects. */
function Work(props: WorkProps) {
  return useContext(Ctx) ? <HouseWork {...props} /> : <group>{props.children}</group>;
}
function HouseWork({ slug, spot, room, tag, frame, face, children }: WorkProps) {
  const s = useShared();
  const group = useRef<THREE.Group>(null!);
  const frames = s.frames;
  useEffect(() => {
    const map = frames.current;
    const key = spot ?? slug;
    map.set(key, () => {
      const facing = face ? new THREE.Vector3(...face).normalize() : undefined;
      if (frame) return { center: new THREE.Vector3(frame[0], frame[1], frame[2]).add(new THREE.Vector3(...OFFSET[room])), radius: frame[3], face: facing, group: group.current };
      const sphere = new THREE.Box3().setFromObject(group.current).getBoundingSphere(new THREE.Sphere());
      return { center: sphere.center, radius: Math.max(sphere.radius, 6), face: facing, group: group.current };
    });
    return () => { map.delete(key); };
  }, [frames, slug, spot, frame, face, room]);
  const here = () => !s.selected.current && !trip.current && Math.abs(s.progress.current - ROOM_INDEX[room]) < 0.2;
  const hot = s.hovered === slug;
  const info = s.titles[slug];
  return (
    <group
      ref={group}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        if (!here() || s.pointerType.current === "touch") return;
        e.stopPropagation(); s.pointed.current = spot ?? slug; s.setHovered(slug); document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        if (s.pointerType.current === "touch") return;
        s.pointed.current = null; s.setHovered(null); document.body.style.cursor = "";
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!here()) return;
        e.stopPropagation();
        if (s.pointerType.current === "touch" && !(hot && s.pointed.current === (spot ?? slug))) { s.pointed.current = spot ?? slug; s.setHovered(slug); return; }
        document.body.style.cursor = "";
        s.spot.current = spot ?? null;
        s.open(slug);
      }}
    >
      <HotCtx.Provider value={hot}>{children}</HotCtx.Provider>
      {hot && info && (s.pointed.current ? s.pointed.current === (spot ?? slug) : !spot) && (
        <Html position={tag} zIndexRange={[20, 10]} style={{ pointerEvents: "none" }}>
          <div className="room-tag"><strong>{info.title}</strong><span>{info.date}</span></div>
        </Html>
      )}
    </group>
  );
}

function useParts() {
  const { nodes } = useGLTF("/scene/room.glb");
  return (name: string) => (nodes[name] as THREE.Mesh).geometry;
}

function Solid({ name, color, roughness, metalness, vertexColors }: { name: string; color: string; roughness?: number; metalness?: number; vertexColors?: boolean }) {
  const part = useParts();
  return <mesh geometry={part(name)} castShadow receiveShadow><Paint color={color} roughness={roughness} metalness={metalness} vertexColors={vertexColors} /></mesh>;
}

/** The Rhino walls have no texture coordinates: lay the paint along each wall, with v = 0 at the floor. */
function withWallUVs(source: THREE.BufferGeometry) {
  const g = source.clone();
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const flat = Math.abs(n.getY(i)) > 0.7;
    const along = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i);
    uv[i * 2] = (flat ? p.getX(i) : along) / 150;
    uv[i * 2 + 1] = flat ? p.getZ(i) / 150 : p.getY(i) / 74;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

const SURFACES = {
  wood: { src: "/scene/tex/wood.jpg", across: 16, along: 24, roughness: 0.48, bump: 0 },
  cord: { src: "/scene/tex/cord.jpg", across: 20, along: 20, roughness: 1, bump: 0.3 }, // wide enough that the ribs read from across the room
};

/**
 * Wraps a texture around a model that has no texture coordinates, one triangle at a time.
 * Wood grain runs along the length of each board. Corduroy ribs all run the same way.
 */
function withBoxUVs(source: THREE.BufferGeometry, kind: keyof typeof SURFACES) {
  const g = source.index ? source.toNonIndexed() : source.clone();
  const p = g.attributes.position;
  const { across, along } = SURFACES[kind];
  const uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) {
    a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1); c.fromBufferAttribute(p, t + 2);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a));
    const nx = Math.abs(n.x), ny = Math.abs(n.y), nz = Math.abs(n.z);
    const top = ny >= nx && ny >= nz;
    const side = nx > nz ? "z" : "x";
    const rise = Math.max(a.y, b.y, c.y) - Math.min(a.y, b.y, c.y);
    const run = Math.max(a[side], b[side], c[side]) - Math.min(a[side], b[side], c[side]);
    const grainFlat = kind === "wood" && run > rise; // rails and aprons: grain runs sideways
    for (let k = 0; k < 3; k++) {
      const v = [a, b, c][k];
      let u0: number, v0: number;
      if (top) { u0 = kind === "wood" ? v.z : v.x; v0 = kind === "wood" ? v.x : v.z; }
      else if (grainFlat) { u0 = v.y; v0 = v[side]; }
      else { u0 = v[side]; v0 = v.y; }
      uv[(t + k) * 2] = u0 / across;
      uv[(t + k) * 2 + 1] = v0 / along;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

function Surfaced({ name, kind, tint }: { name: string; kind: keyof typeof SURFACES; tint?: string }) {
  const part = useParts();
  const source = part(name);
  const surface = SURFACES[kind];
  const raw = useTexture(surface.src) as THREE.Texture;
  const geometry = useMemo(() => withBoxUVs(source, kind), [source, kind]);
  const map = useMemo(() => {
    const t = raw.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; // the photos don't tile, so mirror them to hide seams
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [raw]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <Paint map={map} color={tint} roughness={surface.roughness} bumpMap={surface.bump ? map : undefined} bumpScale={surface.bump || undefined} />
    </mesh>
  );
}

const WALL_THICKNESS = 1.5;

/** The Rhino walls are 3–5" thick: slide each wall's outer face in towards its inner face, so works hung inside stay put. */
function thinWalls(source: THREE.BufferGeometry) {
  const g = source.clone();
  const p = g.attributes.position;
  g.computeBoundingBox();
  const mid = g.boundingBox!.getCenter(new THREE.Vector3());
  for (const axis of [0, 2]) {
    const values = [...new Set(Array.from({ length: p.count }, (_, i) => Math.round(p.getComponent(i, axis) * 100) / 100))].sort((a, b) => a - b);
    const centre = axis === 0 ? mid.x : mid.z;
    for (let k = 0; k < values.length - 1; k++) {
      const [a, b] = [values[k], values[k + 1]];
      if (b - a > 6 || b - a <= WALL_THICKNESS) continue;
      const aInner = Math.abs(a - centre) < Math.abs(b - centre);
      const outer = aInner ? b : a, moved = aInner ? a + WALL_THICKNESS : b - WALL_THICKNESS;
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getComponent(i, axis) - outer) < 0.02) p.setComponent(i, axis, moved);
      k++;
    }
  }
  p.needsUpdate = true;
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

/** Cuts the walls off at `front`, for rooms that stop short of the Rhino model's open side. */
function trimFront(g: THREE.BufferGeometry, front: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > front) p.setZ(i, front);
  p.needsUpdate = true;
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

function Wall({ name, front, look = "plaster" }: { name: string; front: number; look?: Look["wall"] }) {
  const part = useParts();
  const source = part(name);
  const geometry = useMemo(() => withWallUVs(trimFront(thinWalls(source), front)), [source, front]);
  const plaster = T.plaster();
  const bump = T.plasterBump();
  const studio = S.studioWall();
  const paint = look === "studio" ? { map: studio, bumpMap: studio, bumpScale: 0.35, color: "#ffffff" }
    : look === "dark" ? { map: plaster, bumpMap: bump, bumpScale: 0.5, color: "#3a363a" }
    : { map: plaster, bumpMap: bump, bumpScale: 0.5, color: "#ffffff" };
  return (
    <>
      <mesh geometry={geometry} receiveShadow><meshStandardMaterial {...paint} roughness={0.92} /></mesh>
      {/* Seen only where a slice opens the wall: a flat colour inside it makes the cut edge look solid. */}
      <mesh geometry={geometry}><meshBasicMaterial color={look === "dark" ? "#171517" : "#cfc8bc"} side={THREE.BackSide} /></mesh>
    </>
  );
}

function Floor({ x, z, w, d, room, map: plainMap }: { x: number; z: number; w: number; d: number; room: RoomId; map?: THREE.Texture }) {
  const surface = LOOK[room].floor;
  const map = useMemo(() => (surface ? S.tiled(surfaceMap(surface.tex), w, d, surface.tile) : plainMap), [surface, plainMap, w, d]);
  return (
    <mesh position={[x, -0.2, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={map} bumpMap={map} bumpScale={0.35} roughness={0.88} />
    </mesh>
  );
}

/** Red shoji screen, drawn along the exact fold line from the Rhino model. */
function Shoji({ path, h = 52 }: { path: [number, number][]; h?: number }) {
  const red = "#8e2214";
  const panels = useMemo(() => path.slice(1).map(([x, z], i) => {
    const [px, pz] = path[i];
    return { mid: [(x + px) / 2, 0, (z + pz) / 2] as V3, len: Math.hypot(x - px, z - pz), rot: -Math.atan2(z - pz, x - px) };
  }), [path]);
  return (
    <group>
      {panels.map((s, i) => (
        <group key={i} position={s.mid} rotation={[0, s.rot, 0]}>
          <mesh position={[0, h / 2, 0]}><planeGeometry args={[s.len - 1, h - 2]} /><meshStandardMaterial color="#f7eddb" emissive="#f6d8a4" emissiveIntensity={0.28} side={THREE.DoubleSide} transparent opacity={0.92} /></mesh>
          {[-s.len / 2 + 0.6, s.len / 2 - 0.6].map((x) => <mesh key={x} castShadow position={[x, h / 2, 0]}><boxGeometry args={[1.2, h, 1.2]} /><meshStandardMaterial color={red} roughness={0.4} /></mesh>)}
          {[0.6, h - 0.6].map((y) => <mesh key={y} position={[0, y, 0]}><boxGeometry args={[s.len, 1.2, 1.2]} /><meshStandardMaterial color={red} roughness={0.4} /></mesh>)}
          {[1, 2].map((k) => <mesh key={k} position={[-s.len / 2 + (s.len * k) / 3, h / 2, 0]}><boxGeometry args={[0.35, h, 0.5]} /><meshStandardMaterial color={red} /></mesh>)}
          {Array.from({ length: 8 }, (_, k) => <mesh key={k} position={[0, (h * (k + 1)) / 9, 0]}><boxGeometry args={[s.len - 1, 0.35, 0.5]} /><meshStandardMaterial color={red} /></mesh>)}
        </group>
      ))}
    </group>
  );
}

function Ribbon() {
  const receipt = T.receipt();
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      [-43, 15.4, -31], [-42.5, 14.8, -28.5], [-42, 13.2, -26.9], [-41, 8, -25.8], [-39, 2, -23], [-36, 0.5, -15],
      [-28, 0.45, -8], [-33, 0.5, 2], [-22, 0.45, 9],
    ].map(([x, y, z]) => new THREE.Vector3(x + 65, y, z)));
    const n = 90, w = 3.2, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    curve.getSpacedPoints(n).forEach((pt, i) => {
      const tan = curve.getTangentAt(i / n);
      const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w / 2);
      pos.push(pt.x - side.x, pt.y - side.y, pt.z - side.z, pt.x + side.x, pt.y + side.y, pt.z + side.z);
      uv.push(0, (i / n) * 5, 1, (i / n) * 5);
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} castShadow><Paint map={receipt} roughness={0.9} /></mesh>;
}

function TvScreen() {
  const shared = useContext(Ctx); // null outside the house (the single-object viewer): always plays
  const [video] = useState(() => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "metadata" });
    v.setAttribute("playsinline", "");
    return v;
  });
  const tex = useMemo(() => { const t = new THREE.VideoTexture(video); t.colorSpace = THREE.SRGBColorSpace; return t; }, [video]);
  useEffect(() => {
    video.src = "/scene/channel-3.mp4";
    return () => { video.pause(); video.removeAttribute("src"); video.load(); tex.dispose(); };
  }, [video, tex]);
  useFrame(() => {
    const near = !shared || weight(shared.progress.current, ROOM_INDEX.sculptural) > 0.05;
    if (near && video.paused) video.play().catch(() => {});
    if (!near && !video.paused) video.pause();
  });
  return <mesh position={[-2.82, 22, 3]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[19.2, 10.4]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}

/** Julia's plate artwork, cut to its own outline and hung just in front of the Rhino plate. */
function Plate({ x, src }: { x: number; src: string }) {
  const raw = useTexture(src) as THREE.Texture;
  const map = useMemo(() => {
    const t = raw.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [raw]);
  return (
    <mesh position={[x, 36, -46.9]}>
      <planeGeometry args={[14, 14]} />
      <Paint map={map} alphaTest={0.5} roughness={0.25} />
    </mesh>
  );
}

// The receipt ribbon trails a long way across the floor, so frame the table, camera and its first fall.
const POLAROID_FRAME: [number, number, number, number] = [25, 13, -30, 20];
const FACE_LEFT_WALL: V3 = [1, 0.1, 0.25];
const FACE_RIGHT_WALL: V3 = [-1, 0.1, 0.25];

const RUG_LENGTH = 81;

function SculpturalRoom() {
  const rug = useTexture("/scene/tex/rug.webp", (t) => {
    const tex = t as THREE.Texture;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }) as THREE.Texture;
  const rugImage = rug.image as { width: number; height: number };
  const carpet = T.carpet();
  const part = useParts();
  return (
    <group>
      <mesh position={[33.5, 0.05, 2]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
        <planeGeometry args={[RUG_LENGTH * (rugImage.width / rugImage.height), RUG_LENGTH]} />
        <meshStandardMaterial map={rug} alphaTest={0.5} roughness={1} />
      </mesh>
      <mesh position={[107.6, 0.05, -10.45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[35.2, 75.1]} /><meshStandardMaterial map={carpet} roughness={1} /></mesh>
      <Surfaced name="cushions" kind="cord" />
      <Surfaced name="cushion-buttons" kind="cord" tint="#b8b8b8" />
      <Shoji path={[[51, -39], [69, -28], [68, -1], [80, 16]]} />

      <Work slug="polaroid" room="sculptural" tag={[25, 31, -36]} frame={POLAROID_FRAME}>
        <Surfaced name="polaroid-table" kind="wood" />
        <Solid name="camera" color="#ffffff" roughness={0.85} vertexColors />
        <Ribbon />
      </Work>
      <Work slug="rock-and-log" room="sculptural" tag={[-1, 34, 3]}>
        <Surfaced name="tv-stand" kind="wood" />
        <Solid name="tv" color="#111111" roughness={0.3} />
        <Solid name="log" color="#6f7a3d" roughness={0.95} />
        <Suspense fallback={null}><TvScreen /></Suspense>
        <Solid name="rock" color="#777b70" roughness={0.85} />
      </Work>
      <Work slug="landline" room="sculptural" tag={[107, 24, -36]}>
        <Surfaced name="landline-table" kind="wood" />
        <Landline position={[107, 14.2, -36]} rotation={0.18} />
      </Work>
      <Work slug="clock-and-pond" room="sculptural" tag={[18, 48, -45]}>
        <group>
          <mesh geometry={part("plate-left")}><Paint color="#27478f" roughness={0.25} /></mesh>
          <mesh geometry={part("plate-right")}><Paint color="#4b7c81" roughness={0.25} /></mesh>
          <Plate x={5} src="/scene/tex/plate-flower.webp" /><Plate x={30} src="/scene/tex/plate-teal.webp" />
        </group>
      </Work>
    </group>
  );
}

/** Fits an image to a surface like CSS object-fit: cover. `crop` trims black bars from top and bottom. */
function cover(tex: THREE.Texture, w: number, h: number, crop = 0) {
  const t = tex.clone();
  const img = t.image as { width: number; height: number };
  const visible = 1 - 2 * crop;
  const ratio = (img.width / (img.height * visible)) / (w / h);
  t.colorSpace = THREE.SRGBColorSpace;
  if (ratio > 1) { t.repeat.set(1 / ratio, visible); t.offset.set((1 - 1 / ratio) / 2, crop); }
  else { t.repeat.set(1, visible * ratio); t.offset.set(0, crop + (visible * (1 - ratio)) / 2); }
  t.needsUpdate = true;
  return t;
}

function Projection({ src, w, h, index, ...mesh }: { src: string; w: number; h: number; index: number } & React.ComponentProps<"mesh">) {
  const raw = useTexture(src);
  const map = useMemo(() => cover(raw, w, h), [raw, w, h]);
  const shared = useContext(Ctx); // null outside the house: fully shown
  const hot = useContext(HotCtx);
  const mat = useRef<THREE.MeshBasicMaterial>(null!);
  useFrame(() => {
    mat.current.opacity = shared ? weight(shared.progress.current, index) : 1;
    mat.current.color.setScalar(hot ? 1.12 : 0.96);
  });
  return <mesh {...mesh}><planeGeometry args={[w, h]} /><meshBasicMaterial ref={mat} map={map} transparent opacity={0} toneMapped={false} side={THREE.DoubleSide} /></mesh>;
}

/** The say it back card: an etched portrait that turns upright when you look at it (orientation lock). */
function Card({ position, w, h, tilt }: { position: V3; w: number; h: number; tilt: number }) {
  const raw = useTexture("/scene/tex/card-portrait.webp") as THREE.Texture;
  const map = useMemo(() => cover(raw, w, h), [raw, w, h]);
  const hot = useContext(HotCtx);
  const ref = useRef<THREE.Group>(null!);
  useFrame((_, dt) => { ref.current.rotation.z = THREE.MathUtils.damp(ref.current.rotation.z, hot ? 0 : tilt, 4, dt); });
  return (
    <group ref={ref} position={position} rotation={[0, 0, tilt]}>
      <mesh castShadow><boxGeometry args={[w, h, 0.3]} /><Paint color="#f7f3ea" roughness={0.9} /></mesh>
      <mesh position={[0, 0, 0.16]}><planeGeometry args={[w - 0.6, h - 0.6]} /><Paint map={map} roughness={0.9} /></mesh>
    </group>
  );
}

function keyboardTexture() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#b9babd"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#26272a";
  const rows = [14, 14, 13, 12, 11];
  rows.forEach((n, r) => {
    const w = 880 / 14, y = 250 + r * 48;
    for (let k = 0; k < n; k++) g.fillRect(72 + k * w + (14 - n) * w / 2 + 3, 512 - y - 40, w - 6, 40);
  });
  g.fillRect(72 + 4 * 880 / 14, 512 - 202, 5 * 880 / 14, 0);
  g.fillStyle = "#c9cacd"; g.strokeStyle = "#9c9da0"; g.lineWidth = 3;
  g.fillRect(352, 330, 320, 150); g.strokeRect(352, 330, 320, 150);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Corners as seen from the front of each work: bottom-left, bottom-right, top-right, top-left.
const GAMEBOY_SCREEN: [V3, V3, V3, V3] = [[154.15, 32.77, -12.71], [174.65, 42.29, -13.54], [167.4, 57.77, -14.89], [146.91, 48.25, -14.06]];
// don't judge me's laptop on the bedroom desk, its screen read off Julia's Rhino model. The base is as thick as hers.
const LAPTOP_LID: [V3, V3, V3, V3] = [[321.89, 29.12, -36.68], [350.49, 29.12, -21.99], [352.92, 44.2, -26.8], [324.32, 44.2, -41.49]];
const LAPTOP_BASE = 1.51;

/**
 * Julia moved, turned and scaled these works in Rhino when she made the bedroom. The site draws a few of their parts
 * itself (GAME,BOY's screen and heart, the say it back card and finger), still in their old places: each of these moves
 * them the same way her model moved. Measured by fitting the old shapes onto her new ones.
 */
type Move = { position: V3; rotation?: V3; scale: number };
const GAMEBOY_MOVE: Move = { position: [158.691, 31.019, 61.77], rotation: [-1.3231, 0, 0], scale: 0.4581 }; // laid back on the bed
const FRAME_MOVE: Move = { position: [-18.787, 21.021, -5.956], scale: 0.802 }; // say it back's frame and card, above the nightstand
const FINGER_BOX_MOVE: Move = { position: [57.334, 27.264, -71.807], scale: 0.6975 }; // the finger box, on the nightstand
const Moved = ({ by, children }: { by: Move; children: React.ReactNode }) => (
  <group position={by.position} rotation={by.rotation ?? [0, 0, 0]} scale={by.scale}>{children}</group>
);
const FINGER_ROOT: V3 = [191.7, 11.2, 81]; // the middle of the box's hole, before the move
const FINGER_AIM = 0.073; // square to the box's front, which is turned slightly

// Radius along the finger, in inches out from the hole: faint swellings at the two knuckles, then a round tip.
const FINGER_PROFILE = [[-7, 0], [-6.9, 2.3], [0, 2.5], [4, 2.46], [7, 2.66], [10, 2.36], [13, 2.4], [16, 2.24], [18.4, 1.75], [19.6, 0.95], [20, 0]];
const FINGER_FLAT = 0.82; // a little wider than it is tall
const fingerDroop = (z: number) => -0.006 * Math.max(z, 0) ** 2;

/** A plain, softly shaped finger: only enough form to read as one. */
function Finger() {
  const { finger, nail } = useMemo(() => {
    const bend = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + fingerDroop(p.getZ(i)));
      g.computeVertexNormals();
      return g;
    };
    const outline = new THREE.CatmullRomCurve3(FINGER_PROFILE.map(([z, r]) => new THREE.Vector3(r, z, 0)), false, "centripetal")
      .getPoints(72).map((v) => new THREE.Vector2(Math.max(v.x, 0), v.y));
    const body = new THREE.LatheGeometry(outline, 32); // its seam ends up underneath
    body.rotateX(Math.PI / 2).scale(1, FINGER_FLAT, 1);
    const plate = new THREE.SphereGeometry(1, 24, 14);
    plate.scale(1.25, 0.28, 1.75).rotateX(0.16).translate(0, 1.72, 16.7);
    return { finger: bend(body), nail: bend(plate) };
  }, []);
  return (
    <>
      <mesh geometry={finger} castShadow receiveShadow><Paint color="#c88b5c" roughness={0.75} /></mesh>
      <mesh geometry={nail} receiveShadow><Paint color="#d9a883" roughness={0.6} /></mesh>
    </>
  );
}

/** say it back's finger box: the finger wags out of its hole, faster when you come close. */
function FingerBox() {
  const hot = useContext(HotCtx);
  const wag = useRef<THREE.Group>(null!);
  const phase = useRef(0);
  useFrame((_, dt) => {
    phase.current += dt * (hot ? 9 : 3.2);
    wag.current.rotation.y = FINGER_AIM + Math.sin(phase.current) * 0.3;
  });
  return (
    <>
      <Solid name="finger-box" color="#161618" roughness={0.7} />
      <Moved by={FINGER_BOX_MOVE}>
        <group position={FINGER_ROOT}>
          <group ref={wag}><Finger /></group>
        </group>
      </Moved>
    </>
  );
}

/** The ocean floor: a still until it's hovered, then the video plays. */
function OceanFloor({ position, w, d }: { position: V3; w: number; d: number }) {
  const hot = useContext(HotCtx);
  const still = useTexture("/scene/tex/ocean-still.jpg") as THREE.Texture;
  const stillMap = useMemo(() => cover(still, w, d), [still, w, d]);
  const [video] = useState(() => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none" });
    v.setAttribute("playsinline", "");
    return v;
  });
  const [playing, setPlaying] = useState(false);
  const videoMap = useMemo(() => {
    const t = new THREE.VideoTexture(video);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [video]);
  useEffect(() => () => { video.pause(); video.removeAttribute("src"); video.load(); videoMap.dispose(); }, [video, videoMap]);
  useEffect(() => {
    if (!hot) { video.pause(); return; }
    if (!video.src) video.src = "/scene/ocean.mp4";
    const show = () => setPlaying(true);
    video.addEventListener("playing", show, { once: true });
    video.play().catch(() => {});
    return () => video.removeEventListener("playing", show);
  }, [hot, video]);
  // Fit the video like the still, once its size is known.
  useEffect(() => {
    if (!playing) return;
    const ratio = (video.videoWidth / video.videoHeight) / (w / d);
    if (ratio > 1) { videoMap.repeat.set(1 / ratio, 1); videoMap.offset.set((1 - 1 / ratio) / 2, 0); }
    else { videoMap.repeat.set(1, ratio); videoMap.offset.set(0, (1 - ratio) / 2); }
  }, [playing, video, videoMap, w, d]);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={playing ? videoMap : stillMap} roughness={0.7} emissive="#ffffff" emissiveMap={playing ? videoMap : stillMap} emissiveIntensity={0.9} />
    </mesh>
  );
}

function VideoRoom() {
  const i = ROOM_INDEX.video;
  return (
    <group>
      <Surfaced name="benches" kind="wood" />
      <Work slug="theyll-definitely-remember" room="video" tag={[361, 75, -36]} frame={[361.5, 41.6, -37.6, 48]}>
        <group>
          <Solid name="film-screen" color="#101010" roughness={0.35} />
          <Projection src="/scene/tex/still-theyll.jpg" index={i} w={110.7} h={58.7} position={[361.5, 41.6, -37.55]} />
        </group>
      </Work>
    </group>
  );
}

function InstallationsRoom() {
  const i = ROOM_INDEX.installations;
  const carpet = T.carpet();
  return (
    <group>
      <mesh position={[515.5, 0.5, 5.5]} receiveShadow><boxGeometry args={[135, 1, 93]} /><meshStandardMaterial map={carpet} roughness={1} /></mesh>
      <Work slug="video-installation" spot="ocean" room="installations" tag={[515, 8, 18]} frame={[515.5, 1, 5.5, 50]} face={[0, 1.4, 0.3]}>
        <OceanFloor position={[515.5, 1.04, 5.5]} w={135} d={93} />
      </Work>
      <group>
        <Work slug="video-installation" room="installations" tag={[445, 62, 2]} frame={[443, 36, 2.3, 40]} face={FACE_LEFT_WALL}>
          <Projection src="/scene/tex/still-exist.jpg" index={i} w={92} h={52} position={[443, 36, 2.3]} rotation={[0, Math.PI / 2, 0]} />
        </Work>
        <Work slug="video-installation" spot="diseuse" room="installations" tag={[585, 62, 2]} frame={[586.6, 36, 2.3, 40]} face={FACE_RIGHT_WALL}>
          <Projection src="/scene/tex/still-diseuse.jpg" index={i} w={92} h={52} position={[586.6, 36, 2.3]} rotation={[0, -Math.PI / 2, 0]} />
        </Work>
        <Work slug="mom-and-i" room="installations" tag={[515, 70, -44]} frame={[514.8, 37, -45.4, 46]}>
          <WallImage src="/scene/tex/photo-mom-and-i.webp" w={99} h={66} position={[514.8, 37, -45.65]} glow />
        </Work>
      </group>
    </group>
  );
}

/**
 * Julia's bedroom furniture is modelled bigger than the old CASSI room's (a 97" bed, a 53" headboard on a 74" wall).
 * Everything in the room but its walls and window is drawn at this scale, anchored on the floor at the middle of the
 * back wall, so the room keeps the old proportions and has wall to spare.
 */
const BACK_WALL = -46.3;
const BEDROOM_SCALE = 0.7;
const BEDROOM_PIVOT: V3 = [260.17, 0, BACK_WALL];
const scaled = ([x, y, z]: V3): V3 => BEDROOM_PIVOT.map((c, i) => c + ([x, y, z][i] - c) * BEDROOM_SCALE) as V3;
/** A work's zoom frame (centre and radius), for a work drawn at the bedroom's scale. */
const fit = ([x, y, z, r]: [number, number, number, number]): [number, number, number, number] => [...scaled([x, y, z]), r * BEDROOM_SCALE];

/**
 * The nightstand and desk are drawn smaller than Julia modelled them (TABLE of their width and depth, same height),
 * still against the back wall. What stands on them moves in with them: `onTable` is where a point on a table goes.
 */
const TABLE = 0.78;
const NIGHTSTAND: V3 = [170.85, 0, -45.3], DESK: V3 = [345.7, 0, -45.3]; // middle of each table's back edge
const onTable = (t: V3, [x, y, z]: V3): V3 => [t[0] + (x - t[0]) * TABLE, y, t[2] + (z - t[2]) * TABLE];
/** How far a thing standing at `p` on table `t` moves (it keeps its own size). */
const slide = (t: V3, p: V3): V3 => { const q = onTable(t, p); return [q[0] - p[0], 0, q[2] - p[2]]; };
const onTableFit = (t: V3, [x, y, z, r]: [number, number, number, number]) => fit([...onTable(t, [x, y, z]), r]);
const FRAME_SLIDE = slide(NIGHTSTAND, [156.4, 0, -45.3])[0]; // say it back's frame, sideways along the wall
function SmallTable({ name, at }: { name: string; at: V3 }) {
  return <group position={[at[0] * (1 - TABLE), 0, at[2] * (1 - TABLE)]} scale={[TABLE, 1, TABLE]}><Timber name={name} /></group>;
}

/** CASSI is drawn a little smaller than modelled, shrunk towards where she sits on the bed. */
const CASSI_SCALE = 0.85;
const CASSI_SEAT: V3 = [261, 18.4, -3.6];
const atCassi = ([x, y, z]: V3): V3 => CASSI_SEAT.map((c, i) => c + ([x, y, z][i] - c) * CASSI_SCALE) as V3;

// CASSI's photos, hung salon-style on the wall above the headboard (whose top is now at 37").
const CASSI_PHOTOS = [
  { src: "/scene/tex/photo-cassi-bed-1.webp", w: 20, h: 13.3, x: 234, y: 62.5 },
  { src: "/scene/tex/photo-cassi-drawing.webp", w: 14, h: 14 * (1473 / 1640), x: 262, y: 63.5 },
  { src: "/scene/tex/photo-cassi-bed-2.webp", w: 20, h: 13.3, x: 290, y: 62.5 },
  { src: "/scene/tex/photo-cassi-faces.webp", w: 16, h: 16 * (538 / 864), x: 248, y: 44 },
  { src: "/scene/tex/photo-cassi-webcam.webp", w: 16, h: 16 * (562 / 864), x: 276, y: 44 },
];

/** Pale wood, for the bedroom furniture Julia modelled in Rhino. */
function Timber({ name }: { name: string }) {
  const part = useParts();
  const source = part(name);
  const geometry = useMemo(() => withBoxUVs(source, "wood"), [source]);
  const map = useMemo(() => { const t = T.wood("#cfb38d").clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }, []);
  return <mesh geometry={geometry} castShadow receiveShadow><Paint map={map} bumpMap={map} bumpScale={0.25} roughness={0.62} /></mesh>;
}

/** CASSI, lying back in bed: her scanned face, long dark hair, a long neck, a lace dress and taped legs. */
function Cassi() {
  const lace = S.lace(), laceBump = S.laceBump();
  const skin = "#f1dccb";
  return (
    <group>
      <Solid name="cassi-head" color={skin} roughness={0.5} />
      <Solid name="cassi-hair" color="#2b1d16" roughness={0.45} />
      <Solid name="cassi-neck" color={skin} roughness={0.5} />
      {["cassi-body", "cassi-skirt"].map((name) => <Dressed key={name} name={name} map={lace} bump={laceBump} />)}
      <Solid name="cassi-legs" color="#ece3cf" roughness={0.8} />
    </group>
  );
}

/** CASSI's dress: lace a little larger than the model's 3" repeat, so it reads from across the room. */
function Dressed({ name, map, bump }: { name: string; map: THREE.Texture; bump: THREE.Texture }) {
  const part = useParts();
  const [m, b] = useMemo(() => [map, bump].map((t) => { const c = t.clone(); c.repeat.set(0.6, 0.6); c.needsUpdate = true; return c; }), [map, bump]);
  return <mesh geometry={part(name)} castShadow receiveShadow><Paint map={m} bumpMap={b} bumpScale={0.6} roughness={0.85} /></mesh>;
}

/**
 * The bedroom, as Julia modelled it: CASSI sits up in bed with GAME,BOY beside her, say it back is on and above the
 * nightstand, and don't judge me is on the desk to the right of the bed. Evening: a lamp on the desk, night outside.
 */
function Bedroom() {
  const screen = useTexture("/scene/tex/gameboy-screen.webp") as THREE.Texture;
  const keys = useMemo(keyboardTexture, []);
  const djm = useTexture("/scene/tex/photo-djm.webp") as THREE.Texture;
  return (
    <group>
      <Window position={[346.85, 46, 14]} rotationY={-Math.PI / 2} w={30} h={34} sky={S.nightSky()} />
      <Window position={[173.45, 46, 14]} rotationY={Math.PI / 2} w={30} h={34} sky={S.nightSky()} />
      <Work slug="cassi" spot="cassi-photos" room="bedroom" tag={[262, 76, -44]} frame={[262, 54, -46, 30]}>
        {CASSI_PHOTOS.map((ph) => <FramedPhoto key={ph.src} src={ph.src} w={ph.w} h={ph.h} position={[ph.x, ph.y, BACK_WALL]} frame={ph.src.includes("drawing") ? "#b48a5c" : "#151515"} />)}
      </Work>

      <group position={BEDROOM_PIVOT.map((c) => c * (1 - BEDROOM_SCALE)) as V3} scale={BEDROOM_SCALE}>
        <ShagRug x={258.1} z={52} w={128} d={56} />
        <Timber name="bed-frame" />
        <Bed position={[258.1, 15.2, 18.8]} size={[97.4, 9.7, 105]} bare />
        <SmallTable name="nightstand" at={NIGHTSTAND} />
        <SmallTable name="desk" at={DESK} />
        <BedsideLamp position={onTable(DESK, [369, 27, -30])} table={false} />
        <FloorLamp position={FLOOR_LAMP} />

        <Work slug="cassi" room="bedroom" tag={atCassi([262.5, 68, -36])} frame={fit([...atCassi([261, 40, -8]), 34 * CASSI_SCALE])}>
          <group position={CASSI_SEAT.map((c) => c * (1 - CASSI_SCALE)) as V3} scale={CASSI_SCALE}><Cassi /></group>
        </Work>

        <Work slug="gameboy" room="bedroom" tag={[234.6, 38, 44]} frame={fit([234.6, 28.8, 44.2, 16])} face={[0, 0.97, 0.25]}>
          <Solid name="gameboy" color="#2140c4" roughness={0.42} />
          <Solid name="gameboy-button" color="#f3efe6" roughness={0.35} />
          <Solid name="gameboy-dpad" color="#f2d43a" roughness={0.4} />
          <Moved by={GAMEBOY_MOVE}>
            <Quad map={screen} corners={GAMEBOY_SCREEN} />
            <Heart position={[174.85, 33.1, -11.66]} rotation={[-0.087, 0, 0.437]} size={8.4} />
          </Moved>
        </Work>

        {/* The frame hangs on the wall: it only moves along it, to stay over the smaller nightstand. */}
        <Work slug="say-it-back" spot="say-it-back-frame" room="bedroom" tag={[156.4 + FRAME_SLIDE, 72, -41]} frame={fit([156.4 + FRAME_SLIDE, 52.7, -42, 22])}>
          <group position={[FRAME_SLIDE, 0, 0]}>
            <Solid name="frame" color="#151517" roughness={0.45} />
            <Moved by={FRAME_MOVE}><Card position={[218.76, 39.47, -44.6]} w={30.5} h={37.7} tilt={-0.2618} /></Moved>
          </group>
        </Work>
        <Work slug="say-it-back" spot="say-it-back-finger" room="bedroom" tag={onTable(NIGHTSTAND, [189.9, 48, -28])} frame={onTableFit(NIGHTSTAND, [189.9, 34.3, -21.6, 18])}>
          <group position={slide(NIGHTSTAND, [189.85, 0, -27.9])}><FingerBox /></group>
        </Work>
        <Work slug="say-it-back" room="bedroom" tag={onTable(NIGHTSTAND, [161, 33, -21])} frame={onTableFit(NIGHTSTAND, [161.2, 27.7, -21.1, 20])}>
          <group position={slide(NIGHTSTAND, [161.2, 0, -21.1])}><Solid name="phone" color="#3c3e44" roughness={0.3} metalness={0.45} /></group>
        </Work>

        <Work slug="djm" room="bedroom" tag={onTable(DESK, [337, 50, -32])} frame={onTableFit(DESK, [337, 34, -28, 22])}>
          <group position={slide(DESK, [337, 0, -28])}>
            <Laptop lid={LAPTOP_LID} depth={17.1} lidThickness={0.33} thickness={LAPTOP_BASE} radius={1.33} keyboard={keys} />
            <Quad map={djm} corners={inset(LAPTOP_LID, 0.8, 0.06)} />
          </group>
        </Work>
      </group>
    </group>
  );
}

function WallImage({ src, w, h, position, glow }: { src: string; w: number; h: number; position: V3; glow?: boolean }) {
  const raw = useTexture(src);
  const map = useMemo(() => cover(raw, w, h), [raw, w, h]);
  return (
    <group position={position}>
      <mesh position={[0, 0, 0.3]} castShadow><boxGeometry args={[w + 1.4, h + 1.4, 0.6]} /><Paint color="#191919" /></mesh>
      <mesh position={[0, 0, 0.65]}><planeGeometry args={[w, h]} />{glow ? <meshBasicMaterial map={map} color="#bdbab4" toneMapped={false} /> : <Paint map={map} roughness={0.8} />}</mesh>
    </group>
  );
}

/** A window set into a wall, facing +z before `rotationY`: the sky behind glass, white frame, cross bars and a sill. */
function Window({ position, rotationY = 0, w, h, sky }: { position: V3; rotationY?: number; w: number; h: number; sky: THREE.Texture }) {
  const frame = "#f2f0eb", bar = 1.4;
  const bars: [number, number, number, number][] = [
    [0, h / 2 + bar / 2, w + bar * 2, bar], [0, -h / 2 - bar / 2, w + bar * 2, bar], [-w / 2 - bar / 2, 0, bar, h], [w / 2 + bar / 2, 0, bar, h],
    [0, 0, w, bar * 0.6], [0, 0, bar * 0.6, h],
  ];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, 0.05]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
      {bars.map(([x, y, bw, bh], i) => (
        <RoundedBox key={i} args={[bw, bh, i < 4 ? 1.6 : 0.9]} radius={0.25} smoothness={2} position={[x, y, 0.6]} castShadow><Paint color={frame} roughness={0.6} /></RoundedBox>
      ))}
      <RoundedBox args={[w + bar * 4, 1.1, 4.2]} radius={0.3} smoothness={2} position={[0, -h / 2 - bar - 0.5, 2]} castShadow receiveShadow><Paint color={frame} roughness={0.6} /></RoundedBox>
    </group>
  );
}

// The professional room's window, and where its sunlight lands on the floor.
const PRO_WINDOW = { x: -88, y: 42, z: -46.6, w: 56, h: 38 };
const PRO_PATCH = { x: -76, z: -5, w: 56, d: 38 };

/** Sunlight pouring through the professional room's window: a faint shaft of light and a bright patch on the floor. */
function Sunbeam() {
  const { progress } = useShared();
  const patch = S.sunPatch();
  const patchMat = useRef<THREE.MeshBasicMaterial>(null!);
  const shaftMat = useRef<THREE.MeshBasicMaterial>(null!);
  const shaft = useMemo(() => {
    const W = PRO_WINDOW, P = PRO_PATCH;
    const top = [[W.x - W.w / 2, W.y - W.h / 2, W.z], [W.x + W.w / 2, W.y - W.h / 2, W.z], [W.x + W.w / 2, W.y + W.h / 2, W.z], [W.x - W.w / 2, W.y + W.h / 2, W.z]];
    const bottom = [[P.x - P.w / 2, 0.15, P.z - P.d / 2], [P.x + P.w / 2, 0.15, P.z - P.d / 2], [P.x + P.w / 2, 0.15, P.z + P.d / 2], [P.x - P.w / 2, 0.15, P.z + P.d / 2]];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...top.flat(), ...bottom.flat()], 3));
    g.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
    return g;
  }, []);
  useFrame(() => {
    const k = weight(progress.current, ROOM_INDEX.professional);
    patchMat.current.opacity = 0.62 * k;
    shaftMat.current.opacity = 0.07 * k;
  });
  return (
    <group>
      {/* Drawn after the floor, which fades in on top of the plan and would otherwise cover it. */}
      <mesh position={[PRO_PATCH.x, 0.12, PRO_PATCH.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <planeGeometry args={[PRO_PATCH.w, PRO_PATCH.d]} />
        <meshBasicMaterial ref={patchMat} alphaMap={patch} color="#ffc979" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={shaft} renderOrder={3}><meshBasicMaterial ref={shaftMat} color="#ffe6c0" transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
    </group>
  );
}

/** A photo in a deep moulded frame with a white mat, the print set back behind the frame's lip. */
function FramedPhoto({ src, w, h, position, frame = "#151515" }: { src: string; w: number; h: number; position: V3; frame?: string }) {
  const raw = useTexture(src);
  const map = useMemo(() => cover(raw, w, h), [raw, w, h]);
  const mat = Math.min(w, h) * 0.12, fw = 1.5, depth = 2;
  const W = w + mat * 2, H = h + mat * 2;
  const bars: [number, number, number, number][] = [[0, H / 2 + fw / 2, W + fw * 2, fw], [0, -H / 2 - fw / 2, W + fw * 2, fw], [-W / 2 - fw / 2, 0, fw, H], [W / 2 + fw / 2, 0, fw, H]];
  return (
    <group position={position}>
      {bars.map(([x, y, bw, bh], i) => (
        <RoundedBox key={i} args={[bw, bh, depth]} radius={0.35} smoothness={3} position={[x, y, depth / 2]} castShadow><Paint color={frame} roughness={0.45} /></RoundedBox>
      ))}
      <mesh position={[0, 0, 0.45]} receiveShadow><boxGeometry args={[W, H, 0.3]} /><Paint color="#f6f3ec" roughness={0.95} /></mesh>
      <mesh position={[0, 0, 0.62]} receiveShadow><planeGeometry args={[w, h]} /><Paint map={map} roughness={0.7} /></mesh>
    </group>
  );
}

/** A shaggy rug, drawn as stacked layers of strand tips so it reads as fuzzy. */
function ShagRug({ x, z, w, d, color = "#f5eadb" }: { x: number; z: number; w: number; d: number; color?: string }) {
  const fur = useMemo(() => S.tiled(S.furStrands(), w, d, 8), [w, d]);
  const layers = 7, pile = 2.2;
  const base = new THREE.Color(color);
  return (
    <group position={[x, 0.06, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[w, d]} /><meshStandardMaterial color={base.clone().multiplyScalar(0.7)} roughness={1} /></mesh>
      {Array.from({ length: layers }, (_, i) => {
        const t = (i + 1) / layers;
        return (
          <mesh key={i} position={[0, t * pile, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w, d]} />
            <meshLambertMaterial map={fur} color={base.clone().multiplyScalar(0.62 + 0.38 * t)} alphaTest={0.04 + t * 0.92} />
          </mesh>
        );
      })}
    </group>
  );
}

/** A small wooden bedside table with a lamp whose fabric shade glows. */
function BedsideLamp({ position, table = true }: { position: V3; table?: boolean }) {
  const grain = useMemo(() => { const t = T.wood("#b88d5f").clone(); t.needsUpdate = true; return t; }, []);
  return (
    // Without its table, the lamp stands on whatever is at `position` (the table is 22" tall).
    <group position={table ? position : [position[0], position[1] - 22, position[2]]}>
      {table && (
        <>
          <RoundedBox args={[16, 22, 14]} radius={0.6} smoothness={3} position={[0, 11, 0]} castShadow receiveShadow><Paint map={grain} roughness={0.6} /></RoundedBox>
          <mesh position={[0, 13, 7.05]}><planeGeometry args={[12, 0.4]} /><Paint color="#5a3d22" /></mesh>
        </>
      )}
      <mesh position={[0, 22.4, 0]} castShadow><cylinderGeometry args={[2.4, 2.8, 0.9, 24]} /><Paint color="#d9cbb3" roughness={0.4} /></mesh>
      <mesh position={[0, 27, 0]} castShadow><cylinderGeometry args={[0.35, 0.35, 9, 10]} /><Paint color="#b9a27a" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, 31, 0]}><sphereGeometry args={[1, 14, 10]} /><meshBasicMaterial color="#fff1cf" toneMapped={false} /></mesh>
      <mesh position={[0, 32.5, 0]}>
        <cylinderGeometry args={[3.6, 5.4, 7, 32, 1, true]} />
        <meshStandardMaterial color="#f7e7c9" emissive="#ffc98a" emissiveIntensity={1.4} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** The bedroom's second lamp: a tall floor lamp left of the bed, in front of the nightstand (in the room's own inches). */
const FLOOR_LAMP: V3 = [174, 0, 6];
const FLOOR_LAMP_HEIGHT = 58; // to the middle of its shade
function FloorLamp({ position }: { position: V3 }) {
  const h = FLOOR_LAMP_HEIGHT;
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow><cylinderGeometry args={[5.5, 6, 1.2, 32]} /><Paint color="#2a2724" roughness={0.45} metalness={0.4} /></mesh>
      <mesh position={[0, (h - 5) / 2, 0]} castShadow><cylinderGeometry args={[0.45, 0.45, h - 5, 10]} /><Paint color="#2a2724" roughness={0.4} metalness={0.5} /></mesh>
      <mesh position={[0, h - 3.5, 0]}><sphereGeometry args={[1.3, 14, 10]} /><meshBasicMaterial color="#fff1cf" toneMapped={false} /></mesh>
      <mesh position={[0, h, 0]}>
        <cylinderGeometry args={[5, 8, 10, 32, 1, true]} />
        <meshStandardMaterial color="#f7e7c9" emissive="#ffc98a" emissiveIntensity={1.4} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Shrinks a flat face's corners by `by` inches on every side and floats it `out` inches toward the viewer. */
function inset(corners: [V3, V3, V3, V3], by: number, out: number): [V3, V3, V3, V3] {
  const [a, b, c, d] = corners.map((p) => new THREE.Vector3(...p));
  const across = b.clone().sub(a), up = d.clone().sub(a);
  const n = new THREE.Vector3().crossVectors(across, up).normalize().multiplyScalar(out);
  const x = across.normalize().multiplyScalar(by), y = up.normalize().multiplyScalar(by);
  return [a.add(x).add(y), b.sub(x).add(y), c.sub(x).sub(y), d.add(x).sub(y)].map((p) => p.add(n).toArray() as V3) as [V3, V3, V3, V3];
}

/** A flat picture on four corners, listed bottom-left, bottom-right, top-right, top-left as seen from the front. */
function Quad({ corners, map, lit }: { corners: [V3, V3, V3, V3]; map: THREE.Texture; lit?: boolean }) {
  const hot = useContext(HotCtx);
  const [a, b, , d] = corners;
  const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
  const fitted = useMemo(() => cover(map, w, h), [map, w, h]);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(corners.flat(), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  }, [corners]);
  if (lit) return <mesh geometry={geometry} receiveShadow><Paint map={fitted} roughness={0.5} /></mesh>;
  return <mesh geometry={geometry}><meshBasicMaterial map={fitted} color={hot ? "#c9d4ff" : "#ffffff"} toneMapped={false} side={THREE.DoubleSide} /></mesh>;
}

function Display({ corners, src }: { corners: [V3, V3, V3, V3]; src: string }) {
  const raw = useTexture(src) as THREE.Texture;
  return <Quad corners={corners} map={raw} />;
}

const GORILLAZ_SLIDES = ["1", "2", "3", "4"].map((n) => `/scene/tex/slide-${n}.webp`);

/** The big screen by the control table: fades between photos of the Gorillaz interactive. */
function Slideshow({ w, h, ...mesh }: { w: number; h: number } & React.ComponentProps<"group">) {
  const raw = useTexture(GORILLAZ_SLIDES) as THREE.Texture[];
  const maps = useMemo(() => raw.map((t) => cover(t, w, h)), [raw, w, h]);
  const hot = useContext(HotCtx);
  const back = useRef<THREE.MeshBasicMaterial>(null!);
  const front = useRef<THREE.MeshBasicMaterial>(null!);
  useFrame(({ clock }) => {
    const hold = 6, t = clock.elapsedTime / hold, n = maps.length, i = Math.floor(t) % n;
    back.current.map = maps[i];
    front.current.map = maps[(i + 1) % n];
    front.current.opacity = smooth(((t % 1) - 0.82) / 0.18);
  });
  const color = hot ? "#c9d4ff" : "#ffffff";
  return (
    <group {...mesh}>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial ref={back} map={maps[0]} color={color} toneMapped={false} /></mesh>
      <mesh position={[0, 0, 0.02]}><planeGeometry args={[w, h]} /><meshBasicMaterial ref={front} map={maps[1]} color={color} transparent opacity={0} toneMapped={false} /></mesh>
    </group>
  );
}

const BOARD_ITEMS: { src: string; aspect: number }[] = [
  { src: "cart", aspect: 0.714 }, { src: "sign", aspect: 1.18 }, { src: "wics", aspect: 1.44 }, { src: "instruments", aspect: 0.76 }, { src: "mirrors", aspect: 1.29 },
  { src: "shirts", aspect: 0.95 }, { src: "turnoff", aspect: 1.3 }, { src: "granny", aspect: 0.714 }, { src: "catalogue", aspect: 1.28 }, { src: "tote", aspect: 0.94 },
];

function Pinned({ src, aspect, position, tilt }: { src: string; aspect: number; position: V3; tilt: number }) {
  const raw = useTexture(`/scene/tex/board-${src}.webp`) as THREE.Texture;
  const map = useMemo(() => cover(raw, aspect, 1), [raw, aspect]);
  const h = 12.6, w = h * aspect;
  return (
    <group position={position} rotation={[0, 0, tilt]}>
      <mesh position={[0, 0, 0.04]} castShadow><boxGeometry args={[w + 0.5, h + 0.5, 0.05]} /><Paint color="#fbfaf5" roughness={0.9} /></mesh>
      <mesh position={[0, 0, 0.08]}><planeGeometry args={[w, h]} /><Paint map={map} roughness={0.85} /></mesh>
      <mesh position={[0, h / 2 - 0.25, 0.24]} castShadow><sphereGeometry args={[0.34, 12, 10]} /><Paint color="#c8291f" roughness={0.3} /></mesh>
    </group>
  );
}

function BulletinBoard() {
  const part = useParts();
  const source = part("bulletin-board");
  const geometry = useMemo(() => withBoxUVs(source, "wood"), [source]);
  const cork = useMemo(() => {
    const t = T.cork().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.45, 0.45);
    t.needsUpdate = true;
    return t;
  }, []);
  return (
    <group>
      <mesh geometry={geometry} castShadow><Paint map={cork} roughness={0.95} /></mesh>
      {[[-190.5, 63.3, 85.8, 0.7], [-190.5, 30.7, 85.8, 0.7], [-233.2, 47, 0.7, 33.3], [-147.8, 47, 0.7, 33.3]].map(([x, y, w, h]) => (
        <mesh key={`${x}${y}`} position={[x, y, -44.4]} castShadow><boxGeometry args={[w, h, 1]} /><Paint color="#5e3b22" roughness={0.6} /></mesh>
      ))}
      {BOARD_ITEMS.map((item, i) => (
        <Pinned key={item.src} {...item} tilt={[0.025, -0.02, 0.012, -0.03, 0.02][i % 5] * (i > 4 ? -1 : 1)} position={[-190.5 + ((i % 5) - 2) * 16.6, i < 5 ? 54.7 : 39.2, -43.95]} />
      ))}
    </group>
  );
}

/** Shrinks a laptop's screen face slightly and floats it just off the lid, toward the keyboard. */
const onLid = (lid: [V3, V3, V3, V3]) => inset(lid, 0.45, 0.07);

// Where each laptop's screen sits, with the laptops resting on the floor.
const LAPTOPS: { src: string; spot: string; lid: [V3, V3, V3, V3]; center: V3 }[] = [
  { src: "tonton", spot: "web-laptop-1", center: [-151, 6, -8], lid: [[-159.95, 1, -13.7], [-142.33, 1, 1.08], [-139.87, 11, -1.85], [-157.49, 11, -16.64]] },
  { src: "fff", spot: "web-laptop-2", center: [-191, 6, 2], lid: [[-199.95, 1, -3.7], [-182.33, 1, 11.08], [-179.87, 11, 8.15], [-197.49, 11, -6.64]] },
  { src: "tuner", spot: "web-laptop-3", center: [-216, 6, -30], lid: [[-227.24, 1, -27.5], [-204.33, 1, -29.51], [-204.66, 11, -33.33], [-227.57, 11, -31.32]] },
];

// The professional room's laptops use the don't judge me laptop's proportions: thin lid, thin base, keyboard.
const PRO_LAPTOP_BASE = 0.4;
function ProLaptop({ lid }: { lid: [V3, V3, V3, V3] }) {
  const keys = useMemo(keyboardTexture, []);
  const width = Math.hypot(lid[1][0] - lid[0][0], lid[1][2] - lid[0][2]);
  const height = Math.hypot(lid[3][0] - lid[0][0], lid[3][1] - lid[0][1], lid[3][2] - lid[0][2]);
  return (
    <group position={[0, -(lid[0][1] - PRO_LAPTOP_BASE), 0]}>
      <Laptop lid={lid} depth={height * 1.14} lidThickness={width * 0.018} thickness={PRO_LAPTOP_BASE} radius={width * 0.07} keyboard={keys} />
    </group>
  );
}

function ProfessionalRoom() {
  const part = useParts();
  return (
    <group>
      <group>
        <Work slug="design" room="professional" tag={[-190, 66, -43]} frame={[-190.5, 47, -44, 45]}><BulletinBoard /></Work>
        <Window position={[PRO_WINDOW.x, PRO_WINDOW.y, PRO_WINDOW.z]} w={PRO_WINDOW.w} h={PRO_WINDOW.h} sky={S.daySky()} />
        <Work slug="edu" room="professional" tag={[-44, 72, 25]} frame={[-41.5, 37, 25, 62]} face={[-1, 0.1, 0.1]}>
          <mesh geometry={part("gorillaz-screen")} castShadow><Paint color="#101010" roughness={0.35} /></mesh>
          <Slideshow w={128} h={61} position={[-41.56, 37, 25]} rotation={[0, -Math.PI / 2, 0]} />
        </Work>
      </group>
      <Work slug="web" room="professional" tag={[-173, 28, -31]} frame={[-173.6, 12.5, -32, 20]}>
        <Solid name="monitor" color="#141414" roughness={0.35} />
        <Display src="/scene/tex/screen-stockroom.webp" corners={[[-190.6, 5.4, -33.29], [-156.6, 5.4, -30.31], [-156.6, 23.4, -30.31], [-190.6, 23.4, -33.29]]} />
      </Work>
      <Sunbeam />
      {LAPTOPS.map((l) => <ProLaptop key={l.src} lid={l.lid} />)}
      {LAPTOPS.map((l) => (
        <Work key={l.spot} slug="web" spot={l.spot} room="professional" tag={[l.center[0], 18, l.center[2]]} frame={[...l.center, 15]}>
          <group position={[0, -(l.lid[0][1] - PRO_LAPTOP_BASE), 0]}><Display src={`/scene/tex/screen-${l.src}.webp`} corners={onLid(l.lid)} /></group>
        </Work>
      ))}
      <Work slug="edu" spot="edu-control" room="professional" tag={[-101, 40, 22]} frame={[-101, 28, 22, 34]}>
        <Surfaced name="control-table" kind="wood" />
        <Solid name="deck-wheel" color="#eadfc6" roughness={0.55} />
        <Solid name="deck-compass" color="#8f9296" roughness={0.35} metalness={0.6} />
        <Solid name="deck-sensor" color="#2556a6" roughness={0.45} />
        <Solid name="deck-button" color="#e4411c" roughness={0.3} />
        <Solid name="deck-switch-bases" color="#1c1c1e" roughness={0.5} />
        <Solid name="deck-switches" color="#ece7da" roughness={0.45} />
      </Work>
      <Work slug="edu" spot="edu-boards" room="professional" tag={[-165, 38, 83]} frame={[-165.5, 28, 83, 38]}>
        <Surfaced name="breadboard-table" kind="wood" />
        <Breadboards x={-165.5} y={27} z={83} />
      </Work>
    </group>
  );
}

function Rig() {
  const { camera, size, pointer } = useThree();
  const { progress, selected, spot, frames, whiteOut } = useShared();
  const cam = camera as THREE.PerspectiveCamera;
  const look = useRef(new THREE.Vector3());
  const first = useRef(true);
  const zoom = useRef(0);
  const leaning = useRef({ x: 0, v: 0 });
  const active = useRef<string | null>(null);
  const shot = useRef<{ center: THREE.Vector3; radius: number; dir: THREE.Vector3; group: THREE.Object3D | null } | null>(null);
  const { scene } = useThree();
  const fine = useMemo(() => window.matchMedia("(pointer: fine)").matches, []);

  useFrame((_, dt) => {
    const p = THREE.MathUtils.clamp(progress.current, 0, views - 1);
    const narrow = size.width <= 820;
    const panel = 1 - near(p, 0);
    const side = narrow ? 0 : THREE.MathUtils.clamp(size.width * 0.29, 260, 420);
    const bottom = narrow ? size.height * 0.42 : 0;
    // The floorplan uses a very narrow lens from far away, so it reads as a flat (orthographic) axonometric.
    cam.fov = THREE.MathUtils.lerp(PLAN_FOV, ROOM_FOV, panel);
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));

    const view = (k: number) => {
      const V = VIEWS(side, bottom, narrow)[k];
      const usableW = Math.max(120, size.width - V.s), usableH = Math.max(120, size.height - V.b);
      const d = Math.max(V.hw / (t * (usableW / size.height)), (V.hh * size.height) / (t * usableH));
      const c = new THREE.Vector3(...(V.c as V3));
      return { target: c, pos: c.clone().add(new THREE.Vector3(...(V.dir as V3)).normalize().multiplyScalar(d)) };
    };

    const go = trip.current;
    const i = Math.min(views - 2, Math.floor(p));
    // Moves between rooms run a touch past their end and settle back. (Not to or from the whole house, seen from far away.)
    const f = go ? (go.from > 0 && go.to > 0 ? springy(go.t) : smooth(go.t)) : settle(p - i);
    const a = view(go ? go.from : i), b = view(go ? go.to : i + 1);
    const pos = a.pos.lerp(b.pos, f), target = a.target.lerp(b.target, f);

    // Pushing at the scroll stretches the camera toward the next stop on a loose spring; let go and it bounces back.
    const spring = leaning.current;
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      spring.v += (95 * ((go ? 0 : pull.target) - spring.x) - 7 * spring.v) * h;
      spring.x += spring.v * h;
    }
    const lean = spring.x, dir = pull.target ? Math.sign(pull.target) : Math.sign(pull.last), toward = Math.round(p) + dir;
    if (!go && Math.abs(lean) > 0.001 && toward >= 0 && toward < views) {
      const v = view(toward), amount = 0.2 * lean * dir;
      // Never further than a share of how far off the camera stands, as the whole-house view is seen from very far away.
      const stretch = v.pos.clone().sub(pos).multiplyScalar(amount).clampLength(0, 0.2 * Math.abs(lean) * pos.distanceTo(target));
      const share = stretch.length() / Math.max(1, v.pos.distanceTo(pos));
      pos.add(stretch);
      target.add(v.target.clone().sub(target).multiplyScalar(share * Math.sign(amount)));
    }

    // Opening a work: remember what to frame. It stays set while zooming back out.
    if (selected.current !== active.current) {
      active.current = selected.current;
      if (selected.current) {
        shot.current?.group?.traverse((o) => o.layers.disable(FOCUS_LAYER));
        const fr = frames.current.get(spot.current ?? selected.current)?.() ?? { center: target.clone(), radius: 62 };
        const dir = pos.clone().sub(fr.center).normalize();
        if (fr.face) dir.add(fr.face.clone().multiplyScalar(1.2)).normalize();
        shot.current = { center: fr.center, radius: fr.radius, dir, group: fr.group ?? null };
        fr.group?.traverse((o) => o.layers.enable(FOCUS_LAYER));
        scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(FOCUS_LAYER); });
      } else {
        spot.current = null;
      }
    }
    zoom.current = THREE.MathUtils.damp(zoom.current, selected.current ? 1 : 0, 3.4, dt);
    if (!selected.current && zoom.current < 0.001) {
      zoom.current = 0;
      shot.current?.group?.traverse((o) => o.layers.disable(FOCUS_LAYER));
      shot.current = null;
    }
    const e = smooth(zoom.current);
    whiteOut.current.amount = e;
    whiteOut.current.group = shot.current?.group ?? null;

    if (fine && p > 0.5) { pos.x += pointer.x * 7 * (1 - e); pos.y += pointer.y * 3 * (1 - e); }
    if (shot.current) {
      // The work fills the left third on desktop, or the strip above the details on phones.
      const fitW = narrow ? size.width : size.width / 3;
      const fitH = narrow ? size.height * 0.38 : size.height;
      const d = (1.18 * shot.current.radius * size.height) / (t * Math.min(fitW, fitH));
      pos.lerp(shot.current.center.clone().addScaledVector(shot.current.dir, d), e);
      target.lerp(shot.current.center, e);
    }

    const offsetX = THREE.MathUtils.lerp((-side * panel) / 2, narrow ? 0 : size.width / 3, e);
    const offsetY = THREE.MathUtils.lerp((bottom * panel) / 2, narrow ? size.height * 0.31 : 0, e);
    const dist = cam.position.distanceTo(look.current);
    cam.near = Math.max(5, dist - 1200);
    cam.far = dist + 1600;
    cam.setViewOffset(size.width, size.height, offsetX, offsetY, size.width, size.height);
    if (first.current) { cam.position.copy(pos); look.current.copy(target); first.current = false; }
    const k = 9;
    cam.position.x = THREE.MathUtils.damp(cam.position.x, pos.x, k, dt);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, pos.y, k, dt);
    cam.position.z = THREE.MathUtils.damp(cam.position.z, pos.z, k, dt);
    look.current.lerp(target, 1 - Math.exp(-k * dt));
    cam.up.set(0, 1, 0);
    cam.lookAt(look.current);
  });
  return null;
}

/** Draws the room, fades it to white, then draws the opened work back on top. */
function Compositor() {
  const { gl, scene, camera } = useThree();
  const { whiteOut } = useShared();
  const [veil] = useState(() => {
    const material = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
    const veilScene = new THREE.Scene();
    veilScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    return { scene: veilScene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), material };
  });
  useFrame(() => {
    const { amount, group } = whiteOut.current;
    gl.autoClear = true;
    gl.render(scene, camera);
    if (!group || amount < 0.002) return;
    const shadows = gl.shadowMap.autoUpdate;
    gl.autoClear = false;
    veil.material.opacity = amount;
    gl.render(veil.scene, veil.camera);
    gl.clearDepth();
    gl.shadowMap.autoUpdate = false;
    camera.layers.set(FOCUS_LAYER);
    gl.render(scene, camera);
    camera.layers.set(0);
    gl.shadowMap.autoUpdate = shadows;
    gl.autoClear = true;
  }, 1);
  return null;
}

// One floor per room, in Rhino coordinates; FLOORS moves each into its row.
const ROOM_FLOORS: { room: RoomId; x: number; z: number; w: number; d: number }[] = [
  { room: "professional", x: -132, z: 25.5, w: 214, d: 152 },
  { room: "sculptural", x: 53.25, z: 10, w: 152.5, d: 121 },
  { room: "bedroom", x: 260.17, z: 10, w: 182.1, d: 121 },
  { room: "video", x: 362, z: 25.5, w: 152, d: 152 },
  { room: "installations", x: 514.75, z: 25.5, w: 152.5, d: 152 },
];
const FLOORS = ROOM_FLOORS.map(({ room, x, z, w, d }) => ({ room, x: x + OFFSET[room][0], y: OFFSET[room][1], z: z + OFFSET[room][2], w, d, index: ROOM_INDEX[room] }));
const GRASS_POOL = 420;
const GRASS_GROW = 0.38, GRASS_HOLD = 1.5, GRASS_FADE = 1.2;
const GRASS_GREENS = ["#5f7d3a", "#6f8c42", "#4f6f35", "#80984c"];

/** Julia's grass tuft springs up under the mouse as it moves or scrolls, then sinks back. */
function Grass() {
  const { nodes } = useGLTF("/scene/grass.glb");
  const geometry = (nodes.grass as THREE.Mesh).geometry;
  const { camera, gl, clock } = useThree();
  const { progress, selected } = useShared();
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const mouse = useRef({ x: 0, y: 0, over: false, moved: false });
  const [state] = useState(() => ({
    born: new Float32Array(GRASS_POOL).fill(-100), x: new Float32Array(GRASS_POOL), z: new Float32Array(GRASS_POOL),
    turn: new Float32Array(GRASS_POOL), size: new Float32Array(GRASS_POOL), next: 0, live: true,
    lastP: 0, last: new THREE.Vector3(1e6, 0, 1e6), ray: new THREE.Raycaster(), hit: new THREE.Vector3(),
    floor: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), probe: new THREE.Vector3(), y: new Float32Array(GRASS_POOL), matrix: new THREE.Matrix4(), q: new THREE.Quaternion(),
    pos: new THREE.Vector3(), scale: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), ndc: new THREE.Vector2(),
  }));

  useEffect(() => {
    const color = new THREE.Color();
    for (let i = 0; i < GRASS_POOL; i++) {
      mesh.current.setMatrixAt(i, state.matrix.makeScale(0, 0, 0));
      mesh.current.setColorAt(i, color.set(GRASS_GREENS[i % GRASS_GREENS.length]));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    const canvas = gl.domElement;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      mouse.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouse.current.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      mouse.current.over = e.target === canvas;
      mouse.current.moved = true;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl, state]);

  useFrame(() => {
    const now = clock.elapsedTime, s = state, m = mouse.current;
    const scrolled = Math.abs(progress.current - s.lastP) > 0.002;
    s.lastP = progress.current;

    if ((m.moved || scrolled) && m.over && !selected.current) {
      m.moved = false;
      s.ray.setFromCamera(s.ndc.set(m.x, m.y), camera);
      // The nearest storey floor under the mouse, among the rooms on screen.
      let inside = false, best = Infinity;
      for (const f of FLOORS) {
        if (weight(progress.current, f.index) < 0.5) continue;
        s.floor.constant = -f.y;
        if (!s.ray.ray.intersectPlane(s.floor, s.probe)) continue;
        const dist = s.probe.distanceTo(s.ray.ray.origin);
        if (dist < best && Math.abs(s.probe.x - f.x) < f.w / 2 - 1 && Math.abs(s.probe.z - f.z) < f.d / 2 - 1) { best = dist; inside = true; s.hit.copy(s.probe); }
      }
      {
        if (inside && s.hit.distanceTo(s.last) > 2.4) {
          s.last.copy(s.hit);
          for (let n = 0; n < 3; n++) {
            const i = s.next, angle = Math.random() * Math.PI * 2, far = Math.sqrt(Math.random()) * 3.2;
            s.next = (s.next + 1) % GRASS_POOL;
            s.born[i] = now + n * 0.035;
            s.x[i] = s.hit.x + Math.cos(angle) * far;
            s.z[i] = s.hit.z + Math.sin(angle) * far;
            s.y[i] = s.hit.y + 0.04;
            s.turn[i] = Math.random() * Math.PI * 2;
            s.size[i] = 0.5 + Math.random() * 0.35;
            s.live = true;
          }
        }
      }
    }

    if (!s.live) return;
    let any = false;
    for (let i = 0; i < GRASS_POOL; i++) {
      const age = now - s.born[i];
      let h = 0;
      if (age >= 0 && age < GRASS_GROW + GRASS_HOLD + GRASS_FADE) {
        any = true;
        if (age < GRASS_GROW) { const x = age / GRASS_GROW - 1; h = 1 + 2.2 * x * x * x + 1.2 * x * x; }
        else if (age < GRASS_GROW + GRASS_HOLD) h = 1;
        else h = 1 - smooth((age - GRASS_GROW - GRASS_HOLD) / GRASS_FADE);
      } else if (age < 0) any = true;
      if (h <= 0.001) { mesh.current.setMatrixAt(i, s.matrix.makeScale(0, 0, 0)); continue; }
      const w = s.size[i] * (0.75 + 0.25 * Math.min(h, 1));
      s.q.setFromAxisAngle(s.up, s.turn[i] + Math.sin(now * 1.4 + i) * 0.05);
      mesh.current.setMatrixAt(i, s.matrix.compose(s.pos.set(s.x[i], s.y[i], s.z[i]), s.q, s.scale.set(w, s.size[i] * h, w)));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    s.live = any;
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, GRASS_POOL]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.8} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

const ROOM_CENTERS: V3[] = VIEWS(0, 0).map((v): V3 => [v.c[0], Math.max(0, v.c[1] - 22), v.c[2]]);

/** The sun follows the visitor from room to room, so shadows stay sharp in all of them. */
function Sun() {
  const { progress } = useShared();
  const light = useRef<THREE.DirectionalLight>(null!);
  const focus = useRef(new THREE.Vector3(...ROOM_CENTERS[0]));
  useFrame((_, dt) => {
    const room = THREE.MathUtils.clamp(Math.round(progress.current), 0, ROOM_CENTERS.length - 1);
    const [x, y, z] = ROOM_CENTERS[room];
    focus.current.x = THREE.MathUtils.damp(focus.current.x, x, 5, dt);
    focus.current.y = y;
    focus.current.z = THREE.MathUtils.damp(focus.current.z, z, 5, dt);
    light.current.position.copy(focus.current).add(new THREE.Vector3(70, 110, 170));
    light.current.target.position.copy(focus.current);
    light.current.target.updateMatrixWorld();
    light.current.intensity = 1.7 * dimAt(progress.current);
  });
  return (
    <directionalLight
      ref={light} castShadow intensity={1.7} color="#fff5e8"
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006}
      shadow-camera-left={-260} shadow-camera-right={260} shadow-camera-top={200} shadow-camera-bottom={-200} shadow-camera-near={10} shadow-camera-far={520}
    />
  );
}

/** How much a category belongs on screen at scroll position p: 1 on the floorplan or at its own stops, 0 at another category's. */
/**
 * Warm gallery light over whichever room or category is on screen, so the rooms glow against the dark stage.
 * One set of lights moves between rooms rather than one per room, which keeps scrolling smooth.
 */
function RoomGlow() {
  const { progress } = useShared();
  const key = useRef<THREE.PointLight>(null!);
  const fill = useRef<THREE.PointLight>(null!);
  const at = useRef(new THREE.Vector3(...ROOM_CENTERS[0]));
  useFrame((_, dt) => {
    const p = progress.current;
    const [x, y, z] = ROOM_CENTERS[THREE.MathUtils.clamp(Math.round(p), 0, ROOM_CENTERS.length - 1)];
    at.current.x = THREE.MathUtils.damp(at.current.x, x, 4, dt);
    at.current.y = THREE.MathUtils.damp(at.current.y, y, 4, dt);
    at.current.z = THREE.MathUtils.damp(at.current.z, z, 4, dt);
    const plan = 1 - Math.min(p, 1);
    key.current.position.set(at.current.x, at.current.y + 95, at.current.z - 10);
    const dim = dimAt(p);
    key.current.intensity = 9000 * (1 - plan * 0.6) * dim;
    fill.current.position.set(at.current.x + 40, at.current.y + 45, at.current.z + 70);
    fill.current.intensity = 3500 * (1 - plan * 0.6) * dim;
  });
  return (
    <>
      <pointLight ref={key} color="#ffe1b5" distance={320} decay={2} />
      <pointLight ref={fill} color="#ffeedd" distance={240} decay={2} />
    </>
  );
}

/** How dark the scene should be: the Video rooms are black-box theatres, and the bedroom is in the evening. */
function dimAt(p: number) {
  let theatre = 0;
  STOPS.forEach((stop, i) => { if (stop.category === "Video") theatre += near(p, i + 1); });
  const night = near(p, ROOM_INDEX.bedroom), office = near(p, ROOM_INDEX.professional);
  // The office dims a little too, so the sunlight through its window reads.
  return Math.max(0.06, 1 - 0.92 * Math.min(1, theatre) - 0.64 * night - 0.3 * office);
}

const at = (room: RoomId, [x, y, z]: V3): V3 => [x + OFFSET[room][0], y + OFFSET[room][1], z + OFFSET[room][2]];

/**
 * Each room's own light. They always exist and only fade, so moving between rooms never makes the
 * renderer rebuild its shaders. The general light dims for the theatres and the bedroom at night.
 */
function SceneLights() {
  const { progress } = useShared();
  const ambient = useRef<THREE.AmbientLight>(null!);
  const sky = useRef<THREE.HemisphereLight>(null!);
  const sun = useRef<THREE.SpotLight>(null!);
  const lamp = useRef<THREE.PointLight>(null!);
  const floorLamp = useRef<THREE.PointLight>(null!);
  const halmoni = useRef<THREE.PointLight>(null!);
  const film = useRef<THREE.PointLight>(null!);
  const ocean = useRef<THREE.PointLight>(null!);
  const sunAim = useMemo(() => { const o = new THREE.Object3D(); o.position.set(...at("professional", [PRO_PATCH.x, 0, PRO_PATCH.z])); return o; }, []);
  useFrame(() => {
    const p = progress.current, dim = dimAt(p);
    ambient.current.intensity = 1.15 * dim;
    sky.current.intensity = 1.1 * dim;
    sun.current.intensity = 40000 * weight(p, ROOM_INDEX.professional);
    lamp.current.intensity = 2600 * weight(p, ROOM_INDEX.bedroom);
    floorLamp.current.intensity = 1700 * weight(p, ROOM_INDEX.bedroom);
    halmoni.current.intensity = 900 * weight(p, ROOM_INDEX.sculptural);
    // The screens light the theatres. Ordinary point lights here: screen-shaped lights cost far more on every frame.
    film.current.intensity = 5200 * weight(p, ROOM_INDEX.video);
    ocean.current.intensity = 4200 * weight(p, ROOM_INDEX.installations);
  });
  return (
    <>
      <ambientLight ref={ambient} intensity={1.15} color="#fff8ef" />
      <hemisphereLight ref={sky} args={["#fffaf2", "#a89f92", 1.1]} />
      <primitive object={sunAim} />
      <spotLight ref={sun} position={at("professional", [-128, 120, -125])} target={sunAim} color="#ffe2b0" angle={0.42} penumbra={0.7} decay={2} distance={420} intensity={0} />
      <pointLight ref={lamp} position={at("bedroom", scaled(onTable(DESK, [369, 36, -30])))} color="#ffbf73" distance={240} decay={2} intensity={0} />
      <pointLight ref={floorLamp} position={at("bedroom", scaled([FLOOR_LAMP[0], FLOOR_LAMP_HEIGHT - 4, FLOOR_LAMP[2]]))} color="#ffbf73" distance={200} decay={2} intensity={0} />
      <pointLight ref={halmoni} position={at("sculptural", [84, 7, 6])} color="#ffcf8e" distance={80} decay={2} intensity={0} />
      <pointLight ref={film} position={at("video", [361.5, 34, -12])} color="#dde4f2" distance={230} decay={2} intensity={0} />
      <pointLight ref={ocean} position={at("installations", [515.5, 14, 6])} color="#a9c2ec" distance={230} decay={2} intensity={0} />
    </>
  );
}

const SLICE_TOP = 80, SLICE_BOTTOM = -1.5; // inches above the room's floor: over its tallest work, to just under its floor

/**
 * A room on its storey: walls, floor and works. When you leave it, a level cut travels from ceiling to ground and
 * takes everything above it away, until nothing is left. In the whole house or a floor's overview, clicking anywhere
 * in the room enters it.
 */
function Show({ room, floor, children }: { room: RoomId; floor: THREE.Texture; children: React.ReactNode }) {
  const { progress, selected, goTo, pointerType } = useShared();
  const ref = useRef<THREE.Group>(null!);
  const index = ROOM_INDEX[room];
  const [over, setOver] = useState(false);
  const part = useParts();
  const source = part(`walls-${room}`);
  // The floor fills the room up to the outside of its (thinned, trimmed) walls, and no further.
  const f = useMemo(() => {
    const box = trimFront(thinWalls(source), FRONT[room]).boundingBox!;
    return { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, w: box.max.x - box.min.x, d: box.max.z - box.min.z };
  }, [source, room]);

  const [cut] = useState(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0));
  // Every material in the room is cut by the room's own plane, always, so the cut never makes the renderer rebuild shaders.
  useLayoutEffect(() => {
    ref.current.traverse((o) => {
      const material = (o as THREE.Mesh).material;
      for (const m of Array.isArray(material) ? material : material ? [material] : []) {
        m.clippingPlanes = [cut];
        m.clipShadows = true;
        m.needsUpdate = true;
      }
    });
  }, [cut]);

  // Clicking enters the room from the whole house or from its floor's overview, not while moving or inside a room.
  const canEnter = () => {
    if (selected.current || trip.current) return false;
    const p = progress.current, overview = OVERVIEW_AT[index];
    return p < 0.3 || (overview !== undefined && Math.abs(p - overview) < 0.3);
  };
  useFrame(() => {
    const k = weight(progress.current, index);
    ref.current.visible = k > 0.005;
    cut.constant = OFFSET[room][1] + THREE.MathUtils.lerp(SLICE_BOTTOM, SLICE_TOP, k);
    if (over && !canEnter()) { setOver(false); document.body.style.cursor = ""; }
  });
  return (
    <group
      ref={ref} position={OFFSET[room]}
      onClick={(e) => { if (!canEnter()) return; e.stopPropagation(); document.body.style.cursor = ""; goTo(index); }}
      onPointerMove={(e) => { if (!canEnter() || pointerType.current === "touch") return; e.stopPropagation(); setOver(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { setOver(false); if (canEnter()) document.body.style.cursor = ""; }}
    >
      <Floor {...f} room={room} map={floor} />
      <Wall name={`walls-${room}`} front={FRONT[room]} look={LOOK[room].wall} />
      {children}
      {over && (
        <Html position={[f.x, 80, f.z - f.d / 2]} zIndexRange={[20, 10]} style={{ pointerEvents: "none" }}>
          <div className="room-tag room-name mono"><strong>{ROOM_NAMES[room]}</strong></div>
        </Html>
      )}
    </group>
  );
}

/**
 * Passes the share of models and textures loaded so far (0 to 100) to the loading screen. Counts every file itself, because
 * drei's own percentage starts again from 0 with each new batch, and never goes backwards if a file is asked for late.
 */
function LoadProgress({ onProgress }: { onProgress: (n: number) => void }) {
  // Loaders report progress while other parts of the scene are still being set up, so pass it on a frame later.
  useEffect(() => {
    let frame = 0, furthest = 0;
    const send = ({ loaded, total }: { loaded: number; total: number }) => {
      if (total) furthest = Math.max(furthest, (loaded / total) * 100);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => onProgress(furthest));
    };
    send(useProgress.getState());
    const stop = useProgress.subscribe(send);
    return () => { stop(); cancelAnimationFrame(frame); };
  }, [onProgress]);
  return null;
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => { const id = requestAnimationFrame(onReady); return () => cancelAnimationFrame(id); }, [onReady]);
  return null;
}

function World({ onReady }: { onReady: () => void }) {
  const floor = T.paintedFloor();
  return (
    <>
      <Show room="professional" floor={floor}><ProfessionalRoom /></Show>
      <Show room="sculptural" floor={floor}><SculpturalRoom /></Show>
      <Show room="bedroom" floor={floor}><Bedroom /></Show>
      <Show room="video" floor={floor}><VideoRoom /></Show>
      <Show room="installations" floor={floor}><InstallationsRoom /></Show>
      <Grass />
      <Ready onReady={onReady} />
    </>
  );
}

export default function RoomScene({ rooms, progress, hovered, setHovered, goTo, onReady, onProgress, selected, onOpen }: {
  rooms: Room[];
  progress: React.MutableRefObject<number>;
  hovered: string | null;
  setHovered: (slug: string | null) => void;
  goTo: (index: number) => void;
  onReady: () => void;
  onProgress: (n: number) => void;
  selected: string | null;
  onOpen: (slug: string) => void;
}) {
  const pointerType = useRef("mouse");
  const selectedRef = useRef(selected);
  const spot = useRef<string | null>(null);
  const pointed = useRef<string | null>(null);
  const frames = useRef(new Map<string, () => Frame>());
  const whiteOut = useRef<{ amount: number; group: THREE.Object3D | null }>({ amount: 0, group: null });
  const wrap = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    let visible = true, inView = true;
    const update = () => setRunning(visible && inView);
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; update(); });
    if (wrap.current) io.observe(wrap.current);
    const onVis = () => { visible = document.visibilityState === "visible"; update(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", onVis); document.body.style.cursor = ""; };
  }, []);

  useEffect(() => { selectedRef.current = selected; }, [selected]);

  const links = useMemo(() => Object.fromEntries(rooms.flatMap((r) => r.works.map((w) => [w.slug, w]))), [rooms]);
  const shared: Shared = useMemo(() => ({
    progress, hovered, setHovered, goTo, pointerType, titles: links, selected: selectedRef, spot, pointed, frames, whiteOut, open: onOpen,
  }), [progress, hovered, setHovered, goTo, links, onOpen]);

  return (
    <div ref={wrap} className="room-canvas" onPointerDown={(e) => { pointerType.current = e.pointerType; }}>
      <Canvas
        shadows
        frameloop={running ? "always" : "never"}
        dpr={[1, 1.6]}
        camera={{ position: [-86, 600, 140], fov: 24, near: 5, far: 20000 }}
        onCreated={({ gl }) => { gl.localClippingEnabled = true; }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onPointerMissed={() => { if (pointerType.current === "touch") setHovered(null); }}
        aria-label="3D floorplan: Professional Room; Objects (Halmoni, Bedroom); Video (Film, Installations)."
      >
        <Ctx.Provider value={shared}>
          <Rig />
          <Compositor />
          <SceneLights />
          <RoomGlow />
          <Sun />
          <LoadProgress onProgress={onProgress} />
          <Suspense fallback={null}><World onReady={onReady} /></Suspense>
        </Ctx.Provider>
      </Canvas>
    </div>
  );
}

useGLTF.preload("/scene/room.glb");
useGLTF.preload("/scene/grass.glb");
// Ask for every texture at once, so the loading bar knows the whole total and rooms don't wait on each other.
// A new texture still loads if it isn't listed here, only later than the rest.
[
  "wood.jpg", "cord.jpg", "rug.webp", "oled.webp", "plate-flower.webp", "plate-teal.webp", "card-portrait.webp", "gameboy-screen.webp",
  "ocean-still.jpg", "still-theyll.jpg", "still-exist.jpg", "still-diseuse.jpg", "photo-djm.webp", "photo-mom-and-i.webp",
  ...["drawing", "bed-1", "bed-2", "faces", "webcam"].map((n) => `photo-cassi-${n}.webp`),
  ...["stockroom", "tonton", "fff", "tuner"].map((n) => `screen-${n}.webp`),
  ...["cart", "sign", "wics", "instruments", "mirrors", "shirts", "turnoff", "granny", "catalogue", "tote"].map((n) => `board-${n}.webp`),
].forEach((file) => useTexture.preload(`/scene/tex/${file}`));
useTexture.preload(GORILLAZ_SLIDES); // one set, the way Slideshow asks for it

/**
 * Each work's object on its own, for the single-object viewer: the same pieces its <Work> wraps in the house,
 * in the same (room-local) coordinates. The viewer centres and frames whatever it is given.
 */
export const WORK_MODELS: Record<string, () => React.ReactElement> = {
  polaroid: () => (
    <group>
      <Surfaced name="polaroid-table" kind="wood" />
      <Solid name="camera" color="#ffffff" roughness={0.85} vertexColors />
      <Ribbon />
    </group>
  ),
  landline: () => (
    <group>
      <Surfaced name="landline-table" kind="wood" />
      <Landline position={[107, 14.2, -36]} rotation={0.18} />
    </group>
  ),
  "rock-and-log": () => (
    <group>
      <Surfaced name="tv-stand" kind="wood" />
      <Solid name="tv" color="#111111" roughness={0.3} />
      <Solid name="log" color="#6f7a3d" roughness={0.95} />
      <Suspense fallback={null}><TvScreen /></Suspense>
      <Solid name="rock" color="#777b70" roughness={0.85} />
    </group>
  ),
  "clock-and-pond": function ClockAndPond() {
    const part = useParts();
    return (
      <group>
        <mesh geometry={part("plate-left")}><Paint color="#27478f" roughness={0.25} /></mesh>
        <mesh geometry={part("plate-right")}><Paint color="#4b7c81" roughness={0.25} /></mesh>
        <Plate x={5} src="/scene/tex/plate-flower.webp" /><Plate x={30} src="/scene/tex/plate-teal.webp" />
      </group>
    );
  },
  "say-it-back": () => (
    <group>
      <group position={[FRAME_SLIDE, 0, 0]}>
        <Solid name="frame" color="#151517" roughness={0.45} />
        <Moved by={FRAME_MOVE}><Card position={[218.76, 39.47, -44.6]} w={30.5} h={37.7} tilt={-0.2618} /></Moved>
      </group>
      <group position={slide(NIGHTSTAND, [189.85, 0, -27.9])}><FingerBox /></group>
      <group position={slide(NIGHTSTAND, [161.2, 0, -21.1])}><Solid name="phone" color="#3c3e44" roughness={0.3} metalness={0.45} /></group>
    </group>
  ),
  cassi: () => <Cassi />,
  "video-installation": () => (
    <group>
      <OceanFloor position={[515.5, 1.04, 5.5]} w={135} d={93} />
      <Projection src="/scene/tex/still-exist.jpg" index={0} w={92} h={52} position={[443, 36, 2.3]} rotation={[0, Math.PI / 2, 0]} />
      <Projection src="/scene/tex/still-diseuse.jpg" index={0} w={92} h={52} position={[586.6, 36, 2.3]} rotation={[0, -Math.PI / 2, 0]} />
    </group>
  ),
  "theyll-definitely-remember": () => (
    <group>
      <Solid name="film-screen" color="#101010" roughness={0.35} />
      <Projection src="/scene/tex/still-theyll.jpg" index={0} w={110.7} h={58.7} position={[361.5, 41.6, -37.55]} />
    </group>
  ),
  "musical-interactive": () => (
    <group>
      <Surfaced name="control-table" kind="wood" />
      <Solid name="deck-wheel" color="#eadfc6" roughness={0.55} />
      <Solid name="deck-compass" color="#8f9296" roughness={0.35} metalness={0.6} />
      <Solid name="deck-sensor" color="#2556a6" roughness={0.45} />
      <Solid name="deck-button" color="#e4411c" roughness={0.3} />
      <Solid name="deck-switch-bases" color="#1c1c1e" roughness={0.5} />
      <Solid name="deck-switches" color="#ece7da" roughness={0.45} />
    </group>
  ),
  edu: () => (
    <group>
      <Surfaced name="breadboard-table" kind="wood" />
      <Breadboards x={-165.5} y={27} z={83} />
    </group>
  ),
};

/** The whole Halmoni room on its own (walls, floor, furniture and works), for a still of the installation. */
export function HalmoniRoom() {
  const floor = T.paintedFloor();
  const part = useParts();
  const source = part("walls-sculptural");
  const f = useMemo(() => {
    const box = trimFront(thinWalls(source), FRONT.sculptural).boundingBox!;
    return { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, w: box.max.x - box.min.x, d: box.max.z - box.min.z };
  }, [source]);
  return (
    <group>
      <Floor {...f} room="sculptural" map={floor} />
      <Wall name="walls-sculptural" front={FRONT.sculptural} look={LOOK.sculptural.wall} />
      <SculpturalRoom />
    </group>
  );
}
