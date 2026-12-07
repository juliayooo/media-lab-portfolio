"use client";
import * as THREE from "three";

// Painted textures for each room's floor, walls, windows and rug. Each is drawn once and shared.
const cache = new Map<string, THREE.CanvasTexture>();
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function draw(key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  seed = [...key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483646 + 1;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  paint(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

/** A copy of a texture repeated so one tile covers `tile` inches of a w × d surface. */
export function tiled(t: THREE.Texture, w: number, d: number, tile: number) {
  const c = t.clone();
  c.repeat.set(w / tile, d / tile);
  c.needsUpdate = true;
  return c;
}

function grainLines(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, dark: string, n: number) {
  g.strokeStyle = dark;
  for (let i = 0; i < n; i++) {
    const yy = y + rnd() * h, wave = 0.6 + rnd() * 1.6, f = 0.004 + rnd() * 0.01;
    g.globalAlpha = 0.05 + rnd() * 0.12; g.lineWidth = 0.6 + rnd() * 1.2;
    g.beginPath(); g.moveTo(x, yy);
    for (let xx = x; xx <= x + w; xx += 12) g.lineTo(xx, yy + Math.sin(xx * f + i) * wave);
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** Maple butcher-block, as on a well-used workbench: glued strips, grain, knife marks, glue and paint spots. One tile is 60". */
export const workbench = () => draw("workbench", 1024, 1024, (g, w, h) => {
  const strip = w / 34;
  const tones = ["#d9b98c", "#cfae80", "#e2c497", "#c9a676", "#d4b385", "#dcc095"];
  for (let i = 0; i < 34; i++) {
    g.fillStyle = tones[Math.floor(rnd() * tones.length)];
    g.fillRect(0, i * strip, w, strip);
    grainLines(g, 0, i * strip, w, strip, "#8a6a42", 7);
    g.fillStyle = "rgba(90,60,30,0.35)"; g.fillRect(0, i * strip, w, 1.2);
  }
  for (let i = 0; i < 140; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 8 + rnd() * 60;
    g.strokeStyle = rnd() > 0.5 ? "rgba(70,45,20,0.25)" : "rgba(255,240,210,0.3)"; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 34;
    const s = g.createRadialGradient(x, y, r * 0.2, x, y, r);
    s.addColorStop(0, "rgba(80,50,25,0.18)"); s.addColorStop(0.85, "rgba(80,50,25,0.1)"); s.addColorStop(1, "rgba(80,50,25,0)");
    g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const paints = ["#1f4fbf", "#c33a2a", "#222", "#f1e7c8"];
  for (let i = 0; i < 26; i++) {
    g.fillStyle = paints[i % paints.length]; g.globalAlpha = 0.55 + rnd() * 0.4;
    g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 4, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
});

/** Oak floorboards, 5" wide with staggered ends. One tile is 48". */
export const hardwood = () => draw("hardwood", 1024, 1024, (g, w, h) => {
  const board = w / 9.6;
  const tones = ["#a5876a", "#9a7c60", "#b0927a", "#8f7259", "#a88a6d", "#9d8065"];
  for (let col = 0; col < 10; col++) {
    let y = -rnd() * h * 0.6;
    while (y < h) {
      const len = h * (0.45 + rnd() * 0.55);
      g.fillStyle = tones[Math.floor(rnd() * tones.length)];
      g.fillRect(col * board, y, board, len);
      g.save(); g.translate(col * board + board, y); g.rotate(Math.PI / 2);
      grainLines(g, 0, 0, len, board, "#5b3a20", 9);
      g.restore();
      g.fillStyle = "rgba(40,22,10,0.7)"; g.fillRect(col * board, y, board, 1.5);
      y += len;
    }
    g.fillStyle = "rgba(40,22,10,0.6)"; g.fillRect(col * board, 0, 1.5, h);
  }
  const sheen = g.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, "rgba(255,230,200,0.06)"); sheen.addColorStop(0.5, "rgba(255,230,200,0)"); sheen.addColorStop(1, "rgba(255,230,200,0.05)");
  g.fillStyle = sheen; g.fillRect(0, 0, w, h);
});

/**
 * A studio wall: off-white paint gone grubby, with handprint smudges, tape and pin marks, and scuffs
 * gathering near the floor. One copy covers a 150" × 74" wall (the top of the canvas is the top of the wall).
 */
export const studioWall = () => draw("studio-wall", 1536, 768, (g, w, h) => {
  g.fillStyle = "#e9e3d7"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 160;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    const c = rnd() > 0.5 ? "120,105,85" : "160,150,130";
    s.addColorStop(0, `rgba(${c},${0.04 + rnd() * 0.06})`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const floor = g.createLinearGradient(0, h, 0, h * 0.55);
  floor.addColorStop(0, "rgba(95,82,66,0.28)"); floor.addColorStop(1, "rgba(95,82,66,0)");
  g.fillStyle = floor; g.fillRect(0, h * 0.55, w, h * 0.45);
  for (let i = 0; i < 160; i++) {
    const x = rnd() * w, y = h - rnd() * rnd() * h * 0.5, l = 6 + rnd() * 40;
    g.strokeStyle = `rgba(60,50,40,${0.08 + rnd() * 0.2})`; g.lineWidth = 0.8 + rnd() * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (rnd() - 0.5) * 6); g.stroke();
  }
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(225,212,170,${0.35 + rnd() * 0.3})`;
    g.save(); g.translate(rnd() * w, h * (0.15 + rnd() * 0.5)); g.rotate((rnd() - 0.5) * 0.4);
    g.fillRect(0, 0, 18 + rnd() * 30, 7); g.restore();
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = "rgba(60,55,50,0.55)";
    g.beginPath(); g.arc(rnd() * w, h * (0.1 + rnd() * 0.6), 0.9 + rnd(), 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 6; i++) {
    const x = rnd() * w, y = h * (0.2 + rnd() * 0.3);
    g.strokeStyle = "rgba(110,100,85,0.12)"; g.lineWidth = 2 + rnd() * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y + 30 + rnd() * 90); g.stroke();
  }
});

/** Strand tips for a shaggy rug, drawn as layers (shells): each pixel's alpha is that strand's height. */
export const furStrands = () => draw("fur", 512, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  // Clumps of strands, each fading out from a tall centre, so the pile looks tufted rather than speckled.
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w, y = rnd() * h, r = 2.5 + rnd() * 4.5, top = 0.55 + rnd() * 0.45;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `rgba(255,255,255,${top})`); s.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
});

/** Daylight through a window: bright pale sky with a soft glow low down. */
export const daySky = () => draw("day-sky", 256, 256, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, "#d9ecff"); s.addColorStop(0.6, "#f4f8ff"); s.addColorStop(1, "#fff6e2");
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * 0.25, h * 0.2, 0, w * 0.25, h * 0.2, w * 0.7);
  sun.addColorStop(0, "rgba(255,250,235,0.95)"); sun.addColorStop(1, "rgba(255,250,235,0)");
  g.fillStyle = sun; g.fillRect(0, 0, w, h);
});

/** Night through a window: deep navy, a faint city glow along the bottom and a few stars. */
export const nightSky = () => draw("night-sky", 256, 320, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, "#04060d"); s.addColorStop(0.75, "#0b1226"); s.addColorStop(1, "#1d2236");
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(220,225,255,${0.3 + rnd() * 0.5})`;
    g.fillRect(rnd() * w, rnd() * h * 0.6, 1.2, 1.2);
  }
});

/** The sunlit patch a window throws on the floor: four soft panes. */
export const sunPatch = () => draw("sun-patch", 256, 256, (g, w, h) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
  g.filter = "blur(7px)";
  g.fillStyle = "#fff";
  const m = 18, gap = 9, pw = (w - m * 2 - gap) / 2, ph = (h - m * 2 - gap) / 2;
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.fillRect(m + x * (pw + gap), m + y * (ph + gap), pw, ph);
  g.filter = "none";
});

/** Draws one tile of lace: a fine hexagonal net, with small flowers and scalloped bands worked over it. Tiles seamlessly. */
function lacePattern(g: CanvasRenderingContext2D, w: number, h: number, ground: string, thread: string) {
  g.fillStyle = ground; g.fillRect(0, 0, w, h);
  g.strokeStyle = thread; g.fillStyle = thread; g.lineCap = "round";
  // The net: rows of small hexagons.
  const cell = w / 16, rh = cell * Math.sqrt(3) / 2;
  g.lineWidth = w / 340; g.globalAlpha = 0.75;
  for (let row = -1; row * rh < h + rh; row++) {
    for (let col = -1; col * cell < w + cell; col++) {
      const cx = col * cell + (row % 2 ? cell / 2 : 0), cy = row * rh;
      g.beginPath();
      for (let k = 0; k <= 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; g.lineTo(cx + Math.cos(a) * cell * 0.55, cy + Math.sin(a) * cell * 0.55); }
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  // A flower: petals around a ring, with an outline thread, drawn wrapped so it can cross the tile's edge.
  const flower = (x: number, y: number, r: number, petals: number, turn: number) => {
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      g.save(); g.translate(x + ox, y + oy); g.rotate(turn);
      for (let k = 0; k < petals; k++) {
        g.save(); g.rotate((k * Math.PI * 2) / petals);
        g.beginPath(); g.ellipse(r * 0.62, 0, r * 0.4, r * 0.2, 0, 0, Math.PI * 2);
        g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1;
        g.lineWidth = w / 260; g.strokeStyle = ground; g.beginPath(); g.moveTo(r * 0.3, 0); g.lineTo(r * 0.95, 0); g.stroke(); g.strokeStyle = thread;
        g.restore();
      }
      g.beginPath(); g.arc(0, 0, r * 0.2, 0, Math.PI * 2); g.lineWidth = w / 200; g.stroke();
      g.restore();
    }
  };
  flower(w * 0.25, h * 0.27, w * 0.12, 7, 0.3);
  flower(w * 0.75, h * 0.77, w * 0.12, 7, 1.1);
  flower(w * 0.78, h * 0.2, w * 0.06, 5, 0.6);
  flower(w * 0.2, h * 0.72, w * 0.07, 6, 0.1);
  // Two scalloped bands of corded thread, with picots on their arches.
  g.lineWidth = w / 150;
  for (const y0 of [h * 0.5, 0]) {
    for (const oy of y0 === 0 ? [0, h] : [0]) {
      const n = 6, span = w / n;
      g.beginPath();
      for (let k = 0; k < n; k++) g.arc(span * (k + 0.5), y0 + oy, span / 2, Math.PI, 0);
      g.stroke();
      for (let k = 0; k < n; k++) { g.beginPath(); g.arc(span * (k + 0.5), y0 + oy - span / 2 - w / 160, w / 220, 0, Math.PI * 2); g.fill(); }
    }
  }
}

/** Ivory lace over a pale blush slip, for CASSI's dress. */
export const lace = () => draw("lace", 512, 512, (g, w, h) => lacePattern(g, w, h, "#e6cfc8", "#fffaf3"));
/** The same lace as a height map, so the threads stand up from the slip under light. */
export const laceBump = () => draw("lace-bump", 512, 512, (g, w, h) => lacePattern(g, w, h, "#000000", "#ffffff"), false);
