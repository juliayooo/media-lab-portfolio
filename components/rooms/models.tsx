"use client";
import { useMemo } from "react";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "./textures";
import { Paint } from "./paint";

type V3 = [number, number, number];
const vec = (p: V3) => new THREE.Vector3(...p);
const path = (points: V3[]) => new THREE.CatmullRomCurve3(points.map(vec));

/** A coiled phone cord: a small spiral wound around a guiding curve. */
class Coil extends THREE.Curve<THREE.Vector3> {
  private frames;
  constructor(private guide: THREE.Curve<THREE.Vector3>, private turns: number, private radius: number) {
    super();
    this.frames = guide.computeFrenetFrames(200, false);
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const i = Math.min(200, Math.round(t * 200));
    const a = t * this.turns * Math.PI * 2;
    return this.guide.getPointAt(t, target)
      .addScaledVector(this.frames.normals[i], Math.cos(a) * this.radius)
      .addScaledVector(this.frames.binormals[i], Math.sin(a) * this.radius);
  }
}

/** The white trimline phone from the LANDLINE photos: cradle, curved handset, keypad and coiled cord. */
export function Landline({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  const handset = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-4.8, 0);
    s.quadraticCurveTo(0, 0.62, 4.8, 0);
    s.lineTo(4.8, 0.55);
    s.quadraticCurveTo(0, 1.45, -4.8, 0.55);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 3, curveSegments: 20 });
    g.translate(0, 0, -1);
    return g;
  }, []);
  const cord = useMemo(() => {
    const guide = path([[4.9, 0.8, 0], [5.7, 0.2, 0.5], [5.2, 0.14, 2.6], [2.2, 0.14, 3.2], [-1.5, 0.14, 2.7], [-4.4, 0.14, 2.9], [-5.3, 0.2, 1.3], [-5, 0.45, 0.5]]);
    return new THREE.TubeGeometry(new Coil(guide, 62, 0.13), 560, 0.038, 5, false);
  }, []);
  const keys = useMemo(() => Array.from({ length: 12 }, (_, i) => [-1.05 + (i % 4) * 0.72, 1.2, -0.48 + Math.floor(i / 4) * 0.48] as V3), []);
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[10, 0.9, 2.8]} radius={0.3} smoothness={3} position={[0, 0.45, 0]} castShadow receiveShadow><Paint color="#eeebe5" roughness={0.32} /></RoundedBox>
      <group position={[0, 0.82, 0]}>
        <mesh geometry={handset} castShadow><Paint color="#f6f4ef" roughness={0.3} /></mesh>
        <RoundedBox args={[2.5, 0.72, 2.34]} radius={0.28} smoothness={3} position={[-3.45, 0.86, 0]} castShadow><Paint color="#f2f0ea" roughness={0.3} /></RoundedBox>
        <mesh position={[-3.45, 1.2, 0]} scale={[1, 0.18, 1]}><sphereGeometry args={[0.92, 24, 12]} /><Paint color="#f8f6f1" roughness={0.25} /></mesh>
        {[-0.2, 0, 0.2].map((z) => <mesh key={z} position={[-3.45, 1.38, z]}><boxGeometry args={[0.58, 0.02, 0.05]} /><Paint color="#3b3b3b" /></mesh>)}
        <mesh position={[0.05, 1.16, 0]}><boxGeometry args={[3.5, 0.03, 1.72]} /><Paint color="#55575b" roughness={0.5} /></mesh>
        {keys.map((p) => <RoundedBox key={p.join()} args={[0.56, 0.1, 0.36]} radius={0.04} smoothness={2} position={p}><Paint color="#c3c7cc" roughness={0.45} /></RoundedBox>)}
        {[-0.34, -0.17, 0.17, 0.34].map((z) => <mesh key={z} position={[3.55, 0.92, z]}><boxGeometry args={[0.62, 0.02, 0.05]} /><Paint color="#3b3b3b" /></mesh>)}
      </group>
      <mesh geometry={cord} castShadow><Paint color="#17171a" roughness={0.55} /></mesh>
    </group>
  );
}

function crinkleTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#efeadd";
  g.fillRect(0, 0, 256, 256);
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 620; i++) {
    const x = r() * 256, y = r() * 256, a = r() * Math.PI * 2, l = 5 + r() * 13;
    g.strokeStyle = i % 2 ? "rgba(150,138,112,.5)" : "rgba(255,255,250,.85)";
    g.lineWidth = 1 + r() * 1.5;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 1) * l, y + Math.sin(a + 1) * l, x + Math.cos(a) * l * 1.6, y + Math.sin(a) * l * 1.6);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** GAME,BOY's red heart button, standing proud of its square hole. */
export function Heart({ position, rotation, size }: { position: V3; rotation: V3; size: number }) {
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.55);
    s.bezierCurveTo(-0.15, -0.3, -0.5, -0.05, -0.5, 0.22);
    s.bezierCurveTo(-0.5, 0.48, -0.3, 0.6, -0.14, 0.58);
    s.bezierCurveTo(-0.05, 0.57, 0, 0.5, 0, 0.42);
    s.bezierCurveTo(0, 0.5, 0.05, 0.57, 0.14, 0.58);
    s.bezierCurveTo(0.3, 0.6, 0.5, 0.48, 0.5, 0.22);
    s.bezierCurveTo(0.5, -0.05, 0.15, -0.3, 0, -0.55);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 18 });
    g.scale(size * 0.78, size, size);
    g.translate(0, 0, -size * 0.06);
    return g;
  }, [size]);
  return <mesh geometry={geometry} position={position} rotation={rotation} castShadow><Paint color="#d4523c" roughness={0.6} /></mesh>;
}

const BOARD_COLORS = ["#d8272d", "#f2ae1f", "#f4f1e8", "#d8272d", "#20379e", "#f2ae1f", "#20379e", "#f4f1e8", "#d8272d", "#f2ae1f"];
const WIRE_COLORS = ["#e3271f", "#f2c315", "#ef7a1a", "#8d8f94"];

// The stand's side profile, front (+z) to back: two sloped plywood tiers, each with a lip, stepping up.
const TIERS = [
  { front: [5.9, 1.4], back: [0.45, 4.3] },
  { front: [-0.15, 5.05], back: [-5.95, 8.15] },
] as const;
const STAND_LENGTH = 30;
const BOARD_SCALE = 0.88;
// Which tier each of a stand's five boards sits on, and where along it.
const SLOTS = [[0, -10], [0, 0], [0, 10], [1, -5.5], [1, 5.5]] as const;

function tierFrame(tier: number, x: number) {
  const { front, back } = TIERS[tier];
  const slope = Math.atan2(back[1] - front[1], front[0] - back[0]);
  const z = (front[0] + back[0]) / 2, y = (front[1] + back[1]) / 2;
  return { position: new THREE.Vector3(x, y + 0.24 * Math.cos(slope), z + 0.24 * Math.sin(slope)), slope };
}

/** One student's board: black Arduino, coloured breadboard, a tiny glowing screen and a blue USB cable. */
function Board({ color, screen, dots }: { color: string; screen: THREE.Texture; dots: THREE.Texture }) {
  return (
    <group scale={BOARD_SCALE}>
      <RoundedBox args={[5, 0.16, 3.7]} radius={0.05} smoothness={2} position={[0, 0.08, 0]} castShadow><Paint color="#141416" roughness={0.45} /></RoundedBox>
      <mesh position={[-0.2, 0.38, 0]} castShadow><boxGeometry args={[3.2, 0.44, 2.35]} /><Paint color={color} map={dots} roughness={0.55} /></mesh>
      <mesh position={[0.65, 0.76, 0.45]} castShadow><boxGeometry args={[1.62, 0.1, 1.08]} /><Paint color="#101a3a" /></mesh>
      <mesh position={[0.65, 0.82, 0.45]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.4, 0.88]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
      <mesh position={[-1.25, 0.66, -0.55]}><cylinderGeometry args={[0.16, 0.16, 0.2, 10]} /><Paint color="#111" /></mesh>
      <mesh position={[3.05, 0.4, -0.9]} castShadow><boxGeometry args={[1.5, 0.55, 0.62]} /><meshStandardMaterial color="#6f9fd6" transparent opacity={0.85} roughness={0.25} /></mesh>
      <mesh position={[4.4, 0.25, -0.9]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.17, 0.17, 1.3, 8]} /><meshStandardMaterial color="#4f7fc0" roughness={0.4} /></mesh>
      <mesh position={[5.25, 0.012, -0.9]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.5, 18]} /><meshBasicMaterial color="#2b241c" /></mesh>
    </group>
  );
}

/** The workshop's birch plywood display stand. */
function Stand() {
  const ply = T.plywood();
  const side = useMemo(() => {
    const shape = new THREE.Shape([[-6.45, 0], [-6.45, 1.9], [-0.15, 5.4], [5.95, 8.65], [5.95, 0]].map(([u, v]) => new THREE.Vector2(u, v)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    return g;
  }, []);
  const planks = TIERS.map(({ front, back }) => {
    const length = Math.hypot(front[0] - back[0], front[1] - back[1]);
    const slope = Math.atan2(back[1] - front[1], front[0] - back[0]);
    return { length, slope, z: (front[0] + back[0]) / 2, y: (front[1] + back[1]) / 2 };
  });
  return (
    <group>
      {[-STAND_LENGTH / 2, STAND_LENGTH / 2 - 0.55].map((x) => <mesh key={x} geometry={side} position={[x, 0, 0]} castShadow receiveShadow><Paint color="#ead3ab" map={ply} roughness={0.7} /></mesh>)}
      {planks.map((p, i) => (
        <mesh key={i} position={[0, p.y, p.z]} rotation={[p.slope, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[STAND_LENGTH - 1.1, 0.45, p.length + 0.4]} /><Paint color="#efd9b2" map={ply} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 0.95, 6.2]} castShadow><boxGeometry args={[STAND_LENGTH - 1.1, 1.9, 0.5]} /><Paint color="#ead3ab" map={ply} roughness={0.7} /></mesh>
      <mesh position={[0, 2.7, -0.15]} castShadow><boxGeometry args={[STAND_LENGTH - 1.1, 5.4, 0.5]} /><Paint color="#ead3ab" map={ply} roughness={0.7} /></mesh>
      <mesh position={[0, 4.3, -6.2]} castShadow><boxGeometry args={[STAND_LENGTH - 1.1, 8.6, 0.5]} /><Paint color="#ead3ab" map={ply} roughness={0.7} /></mesh>
    </group>
  );
}

/** The students' breadboard photo galleries: boards showing their real pixel art, on two plywood stands. */
export function Breadboards({ x, y, z, gap = 33 }: { x: number; y: number; z: number; gap?: number }) {
  const atlas = useTexture("/scene/tex/oled.webp") as THREE.Texture;
  const dots = T.breadboard();
  const screens = useMemo(() => BOARD_COLORS.map((_, i) => {
    const t = atlas.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(1 / 5, 1 / 2);
    t.offset.set((i % 5) / 5, i < 5 ? 0.5 : 0);
    t.needsUpdate = true;
    return t;
  }), [atlas]);
  const stands = useMemo(() => [-gap / 2, gap / 2], [gap]);
  const boards = useMemo(() => stands.flatMap((sx, s) => SLOTS.map(([tier, bx], k) => {
    const { position, slope } = tierFrame(tier, bx);
    return { i: s * 5 + k, position: position.add(new THREE.Vector3(sx, 0, 0)), slope };
  })), [stands]);
  // All the jumper wires, merged into one mesh per colour.
  const wires = useMemo(() => WIRE_COLORS.map((_, color) => mergeGeometries(boards.flatMap(({ i, position, slope }) => {
    const a = (i + color * 2.3) * 1.9;
    const place = new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromEuler(new THREE.Euler(slope, 0, 0)), new THREE.Vector3().setScalar(BOARD_SCALE));
    return [0, 1].map((k) => {
      const from = new THREE.Vector3(Math.cos(a + k) * 1.2, 0.56, 1.05 * (k ? 1 : -1));
      const to = new THREE.Vector3(Math.sin(a * 1.3 + k) * 1.9, 0.2, -1.5 * (k ? 1 : -1));
      const mid = from.clone().lerp(to, 0.5).setY(1 + (color % 3) * 0.2);
      return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, to), 10, 0.035, 4, false).applyMatrix4(place);
    });
  }))!), [boards]);
  return (
    <group position={[x, y, z]}>
      {stands.map((sx) => <group key={sx} position={[sx, 0, 0]}><Stand /></group>)}
      {boards.map(({ i, position, slope }) => (
        <group key={i} position={position} rotation={[slope, (i % 2 ? 1 : -1) * 0.03, 0]}>
          <Board color={BOARD_COLORS[i]} screen={screens[i]} dots={dots} />
        </group>
      ))}
      {wires.map((g, i) => <mesh key={i} geometry={g}><Paint color={WIRE_COLORS[i]} roughness={0.5} /></mesh>)}
    </group>
  );
}

/** CASSI's bed, as in her photos: pale wood frame, white mattress, rumpled pink sheets and pillows. Head end at the back (-z). */
/** Fine linen weave for the bedding. */
function linenTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f4f1ec"; g.fillRect(0, 0, 256, 256);
  let seed = 5;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 256; i += 2) {
    g.globalAlpha = 0.05 + r() * 0.09;
    g.fillStyle = r() > 0.5 ? "#b9b2a7" : "#ffffff";
    g.fillRect(0, i, 256, 1);
    g.fillStyle = r() > 0.5 ? "#c4bdb2" : "#ffffff";
    g.fillRect(i, 0, 1, 256);
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.anisotropy = 8;
  return t;
}

/** A seeded random number source, so the folds come out the same on every visit. */
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

type Ridge = { x: number; z: number; dx: number; dz: number; len: number; width: number; amp: number };
/** Raised folds in cloth: each is a soft ridge along a short line, tapering to nothing at its ends, with a slight trough either side. */
function ridges(rnd: () => number, n: number, area: [number, number, number, number], amp: [number, number], width: [number, number], len: [number, number], angle?: (x: number, z: number) => number): Ridge[] {
  const [x0, x1, z0, z1] = area;
  return Array.from({ length: n }, () => {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
    const a = angle ? angle(x, z) + (rnd() - 0.5) * 0.6 : rnd() * Math.PI;
    return { x, z, dx: Math.cos(a), dz: Math.sin(a), len: len[0] + rnd() * (len[1] - len[0]), width: width[0] + rnd() * (width[1] - width[0]), amp: amp[0] + rnd() * (amp[1] - amp[0]) };
  });
}
function foldHeight(list: Ridge[], x: number, z: number) {
  let sum = 0;
  for (const r of list) {
    const px = x - r.x, pz = z - r.z;
    const t = (px * r.dx + pz * r.dz) / (r.len / 2);
    if (t <= -1 || t >= 1) continue;
    const d = (-px * r.dz + pz * r.dx) / r.width;
    const taper = Math.cos((t * Math.PI) / 2) ** 2;
    sum += r.amp * taper * (1 - 0.6 * d * d) * Math.exp(-d * d);
  }
  return sum;
}

/**
 * The duvet, modelled as real cloth: it lies on the mattress top from `z0` to the foot, rolls over the sides and foot
 * and hangs down `drop`, with soft folds across the top and curtain-like folds where it hangs.
 */
function duvetGeometry(w: number, top: number, z0: number, z1: number, drop: number) {
  const rnd = seeded(23);
  const R = 2.2, bend = (Math.PI * R) / 2;
  const folds = [
    ...ridges(rnd, 11, [-w / 2, w / 2, z0 + 4, z1], [1, 2.1], [1.6, 3.2], [16, 40], (x) => Math.PI / 2 + x * 0.02),
    ...ridges(rnd, 30, [-w / 2, w / 2, z0, z1], [0.5, 1.1], [0.8, 1.6], [7, 18]),
    ...ridges(rnd, 80, [-w / 2, w / 2, z0, z1], [0.2, 0.45], [0.35, 0.7], [3, 9]),
  ];
  // How far out and down the cloth has gone, `s` inches past the mattress edge.
  const hang = (s: number) => (s <= 0 ? { out: 0, down: 0, tilt: 0 }
    : s < bend ? { out: R * Math.sin(s / R), down: R * (1 - Math.cos(s / R)), tilt: s / R }
    : { out: R + (s - bend) * 0.1, down: R + (s - bend), tilt: Math.PI / 2 });
  const across = 150, along = 120;
  const g = new THREE.PlaneGeometry(1, 1, across, along);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = (uv.getX(i) - 0.5) * (w + drop * 2), v = z0 + (1 - uv.getY(i)) * (z1 - z0 + drop);
    const sx = Math.max(0, Math.abs(u) - w / 2), sz = Math.max(0, v - z1);
    const hx = hang(sx), hz = hang(sz);
    const cu = Math.sign(u) * Math.min(Math.abs(u), w / 2), cv = Math.min(v, z1);
    // The cloth surface's outward direction, to push the folds along.
    const n = new THREE.Vector3(Math.sign(u) * Math.sin(hx.tilt), Math.cos(hx.tilt) * Math.cos(hz.tilt), Math.sin(hz.tilt)).normalize();
    let lift = 0.5 + foldHeight(folds, cu, cv) * (1 - 0.6 * Math.min(1, Math.max(sx, sz) / drop));
    // Where it hangs, the weight of the cloth gathers it into vertical folds that deepen toward the hem.
    const hanging = Math.min(1, Math.max(sx, sz) / bend);
    if (hanging > 0) {
      const edge = sz > sx ? cu : cv;
      lift += hanging * (0.55 * Math.sin(edge * 0.42 + (sz > sx ? 1.3 : 0.2)) + 0.3 * Math.sin(edge * 0.95 + 2.1)) * Math.min(1, Math.max(sx, sz) / drop + 0.3);
    }
    const corner = Math.min(hx.down, hz.down);
    p.setXYZ(i,
      Math.sign(u) * (Math.abs(cu) + hx.out) + n.x * lift,
      top - Math.max(hx.down, hz.down) - corner * 0.3 + n.y * lift,
      cv + hz.out + n.z * lift);
  }
  g.computeVertexNormals();
  return g;
}

/** The sheet folded back over the top of the duvet: a soft roll with crumpled, uneven thickness. */
function turnDownGeometry(w: number, y: number, z: number, radius: number) {
  const rnd = seeded(41);
  const centre = (x: number) => new THREE.Vector3(x, y + Math.sin(x * 0.21) * 0.25, z + Math.sin(x * 0.13 + 1) * 0.6);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, k) => centre(-w / 2 - 1 + (k / 11) * (w + 2))));
  const g = new THREE.TubeGeometry(curve, 120, radius, 22, false);
  const phase = Array.from({ length: 4 }, () => rnd() * 6);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = centre(v.x), off = v.clone().sub(c), a = Math.atan2(off.y, off.z);
    const k = 1 + 0.16 * Math.sin(v.x * 0.55 + a * 2 + phase[0]) + 0.1 * Math.sin(v.x * 1.7 + a * 3 + phase[1]) + 0.06 * Math.sin(v.x * 3.1 - a * 5 + phase[2]);
    // Flattened where it rests on the duvet.
    off.multiplyScalar(k);
    if (off.y < 0) off.y *= 0.55;
    p.setXYZ(i, c.x + off.x, c.y + off.y, c.z + off.z);
  }
  g.computeVertexNormals();
  return g;
}

/** A pillow: plump in the middle, pinched flat at its seams, with creases running in from the corners and a dent where a head was. */
function pillowGeometry(W: number, T: number, L: number, seed: number) {
  const rnd = seeded(seed);
  const creases = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([cx, cz]) => Array.from({ length: 3 }, () => {
    const a = Math.atan2(-cz, -cx) + (rnd() - 0.5) * 0.9;
    return { x: cx * 0.95, z: cz * 0.95, dx: Math.cos(a), dz: Math.sin(a), len: 0.5 + rnd() * 0.5, width: 0.05 + rnd() * 0.05, amp: 0.16 + rnd() * 0.18 };
  }));
  const crumples = ridges(rnd, 22, [-0.85, 0.85, -0.85, 0.85], [0.06, 0.13], [0.035, 0.08], [0.2, 0.55]);
  const dent = { x: (rnd() - 0.5) * 0.4, z: (rnd() - 0.5) * 0.3 };
  const g = new THREE.BoxGeometry(2, 2, 2, 48, 1, 36);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fill = Math.max(0, (1 - Math.abs(x) ** 6) * (1 - Math.abs(z) ** 6));
    const lineCrease = creases.reduce((s, c) => {
      const px = x - c.x, pz = z - c.z, t = px * c.dx + pz * c.dz;
      if (t < 0 || t > c.len) return s;
      const d = (-px * c.dz + pz * c.dx) / c.width;
      return s + c.amp * Math.sin((Math.PI * t) / c.len) * Math.exp(-d * d);
    }, 0);
    const press = y > 0 ? 0.28 * Math.exp(-(((x - dent.x) / 0.45) ** 2) - ((z - dent.z) / 0.5) ** 2) : 0;
    const thick = (T / 2) * (fill ** 0.5 + (lineCrease + foldHeight(crumples, x, z) - press) * fill ** 0.25);
    p.setXYZ(i, x * (W / 2) * (1 - 0.06 * (1 - z * z)), Math.sign(y) * Math.max(0.05, thick), z * (L / 2) * (1 - 0.08 * (1 - x * x)));
  }
  g.computeVertexNormals();
  return g;
}

export function Bed({ position, size: [w, h, l], bare = false }: { position: V3; size: V3; bare?: boolean }) {
  const crinkle = useMemo(crinkleTexture, []);
  const linen = useMemo(linenTexture, []);
  const duvetStart = -l * 0.22 + 0.5;
  const duvet = useMemo(() => duvetGeometry(w, h + 0.4, duvetStart, l / 2, 8.5), [w, h, l, duvetStart]);
  const turnDown = useMemo(() => turnDownGeometry(w, h + 1.6, duvetStart, 1.7), [w, h, duvetStart]);
  const pillows = useMemo(() => [pillowGeometry(w / 2 - 3, 5.2, 15, 7), pillowGeometry(w / 2 - 3, 5.2, 15, 19)], [w]);
  const grain = useMemo(() => { const t = T.wood("#cfb38d").clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.needsUpdate = true; return t; }, []);
  // `bare`: only the mattress and bedding, for a bed whose frame and headboard come from Rhino.
  const sheet = "#efd3d0", frame = bare ? 0 : h * 0.45, mattress = h - frame;
  const timber = { map: grain, bumpMap: grain, bumpScale: 0.25, roughness: 0.62 };
  return (
    <group position={position}>
      {!bare && (
        <>
          <mesh position={[0, frame / 2 + 1.5, 0]} castShadow receiveShadow><boxGeometry args={[w + 2, frame - 3, l + 2]} /><Paint {...timber} /></mesh>
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
            <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.5), 1.5, sz * (l / 2 - 0.5)]} castShadow><boxGeometry args={[3, 3, 3]} /><Paint {...timber} /></mesh>
          ))}
          <mesh position={[0, h * 1.3, -l / 2 - 1]} castShadow receiveShadow><boxGeometry args={[w + 2, h * 1.6, 2]} /><Paint {...timber} /></mesh>
        </>
      )}
      <RoundedBox args={[w, mattress, l]} radius={2} smoothness={4} position={[0, frame + mattress / 2, 0]} castShadow receiveShadow>
        <Paint color="#fbf8f3" map={linen} bumpMap={linen} bumpScale={0.4} roughness={0.92} />
      </RoundedBox>
      <mesh geometry={duvet} castShadow receiveShadow><Paint color={sheet} map={linen} bumpMap={crinkle} bumpScale={0.35} roughness={0.95} /></mesh>
      <mesh geometry={turnDown} castShadow receiveShadow><Paint color={sheet} map={linen} bumpMap={crinkle} bumpScale={0.35} roughness={0.95} /></mesh>
      {[-1, 1].map((sx, k) => (
        <mesh key={sx} geometry={pillows[k]} position={[sx * (w / 4), h + 2.1, -l / 2 + 9.5]} rotation={[0.1, sx * 0.05, sx * 0.02]} castShadow receiveShadow>
          <Paint color={sx < 0 ? "#f8efed" : "#f1dcd9"} map={linen} bumpMap={crinkle} bumpScale={0.3} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

/** A flat slab with rounded corners in plan and softened edges, centred on the origin: w across, l along, t thick (along z). */
function slab(w: number, l: number, t: number, r: number) {
  const bevel = Math.min(t * 0.3, 0.25);
  const g = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, l - bevel * 2, Math.max(r - bevel, 0.05)), { depth: t - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -t / 2 + bevel);
  return g;
}

/**
 * An aluminium laptop with filleted corners, built from its lid: `lid` is the screen face (bottom-left, bottom-right,
 * top-right, top-left as seen from the front; the bottom edge is the hinge). The base rests on the floor in front of it.
 */
export function Laptop({ lid, depth, lidThickness, thickness, radius, keyboard }: { lid: [V3, V3, V3, V3]; depth: number; lidThickness: number; thickness: number; radius: number; keyboard?: THREE.Texture }) {
  const parts = useMemo(() => {
    const [a, b, c, d] = lid.map((p) => new THREE.Vector3(...p));
    const across = b.clone().sub(a), up = d.clone().sub(a);
    const width = across.length(), height = up.length();
    const x = across.normalize(), y = up.normalize(), n = new THREE.Vector3().crossVectors(x, y).normalize();
    const lidAt = a.clone().add(b).add(c).add(d).multiplyScalar(0.25).addScaledVector(n, -lidThickness / 2);
    const lidTurn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
    const fwd = new THREE.Vector3(x.z, 0, -x.x);
    if (fwd.dot(n) < 0) fwd.negate();
    // The base's top meets the hinge; its underside is `thickness` below.
    const baseAt = a.clone().add(b).multiplyScalar(0.5).addScaledVector(fwd, depth / 2).setY(a.y - thickness / 2);
    const deckAt = baseAt.clone().setY(a.y + 0.03);
    // The keyboard faces up with its keys toward the hinge; build a right-handed frame so it is never mirrored.
    const skyward = new THREE.Vector3(0, 1, 0);
    let deckX = x.clone(), deckY = new THREE.Vector3().crossVectors(skyward, deckX);
    if (deckY.dot(fwd) > 0) { deckX = deckX.negate(); deckY = deckY.negate(); }
    const deckTurn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(deckX, deckY, skyward));
    const inset = Math.min(width, depth) * 0.05;
    const deck = { geometry: new THREE.PlaneGeometry(width - inset * 2, depth - inset * 2), position: deckAt, quaternion: deckTurn };
    const baseTurn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, fwd, new THREE.Vector3().crossVectors(x, fwd)));
    return {
      lid: { geometry: slab(width + 0.6, height + 0.4, lidThickness, radius), position: lidAt, quaternion: lidTurn },
      base: { geometry: slab(width + 0.6, depth, thickness, radius), position: baseAt, quaternion: baseTurn },
      deck,
    };
  }, [lid, depth, lidThickness, thickness, radius]);
  const metal = { color: "#b9babd", metalness: 0.55, roughness: 0.36 };
  return (
    <group>
      <mesh {...parts.lid} castShadow receiveShadow><Paint {...metal} /></mesh>
      <mesh {...parts.base} castShadow receiveShadow><Paint {...metal} /></mesh>
      {keyboard && <mesh {...parts.deck} receiveShadow><Paint map={keyboard} roughness={0.5} /></mesh>}
    </group>
  );
}
