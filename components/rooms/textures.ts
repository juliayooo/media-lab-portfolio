import * as THREE from "three";

// Small procedural canvas textures: zero network cost, generated once and cached.
const cache = new Map<string, THREE.CanvasTexture>();

function make(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { repeat?: [number, number]; pixel?: boolean } = {}) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  if (opts.pixel) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  cache.set(key, t);
  return t;
}

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function speckle(g: CanvasRenderingContext2D, w: number, h: number, base: string, dots: string[], n: number, size = 1.6) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    g.fillStyle = dots[i % dots.length];
    g.globalAlpha = 0.25 + rnd() * 0.5;
    g.fillRect(rnd() * w, rnd() * h, size * rnd() + 0.5, size * rnd() + 0.5);
  }
  g.globalAlpha = 1;
}

export const carpet = () => make("carpet", 256, 256, (g, w, h) => speckle(g, w, h, "#3b3b3e", ["#2c2c2f", "#4a4a4e", "#333336"], 9000, 2), { repeat: [4, 4] });
export const wood = (tone = "#6b3f22") => make("wood" + tone, 256, 256, (g, w, h) => {
  g.fillStyle = tone; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) {
    g.strokeStyle = rnd() > 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.05)";
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + y * 0.2) * 1.5);
    g.stroke();
  }
});

export const plywood = () => wood("#c9a979");

export const cork = () => make("cork", 256, 192, (g, w, h) => speckle(g, w, h, "#b98b57", ["#8f653a", "#d4a874", "#a07444"], 7000, 2.2));

/** Soft round patches of colour, for uneven paint and concrete. */
function blotches(g: CanvasRenderingContext2D, w: number, h: number, colors: string[], n: number, min: number, max: number, alpha: number) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = min + rnd() * (max - min), strength = alpha * (0.45 + rnd() * 0.55);
    // Drawn at each horizontal wrap so the texture tiles without a seam.
    for (const dx of [-w, 0, w]) {
      const grad = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      const color = colors[i % colors.length];
      grad.addColorStop(0, color);
      grad.addColorStop(1, `${color}00`); // same colour, so soft edges never darken
      g.globalAlpha = strength;
      g.fillStyle = grad;
      g.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  }
  g.globalAlpha = 1;
}

/** Pale grey painted concrete, like the gallery floor. */
export const paintedFloor = () => make("painted-floor", 1024, 1024, (g, w, h) => {
  g.fillStyle = "#babebd"; g.fillRect(0, 0, w, h);
  blotches(g, w, h, ["#c4c8c7", "#b0b4b4", "#bcc0bf"], 60, 60, 240, 0.2);
  for (let i = 0; i < 16000; i++) {
    g.fillStyle = i % 2 ? "#d0d3d2" : "#969a9b";
    g.globalAlpha = 0.05 + rnd() * 0.12;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.4, 1 + rnd() * 1.4);
  }
  g.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI * 2, l = 12 + rnd() * 70;
    g.strokeStyle = i % 3 ? "#83878a" : "#dcdfde";
    g.globalAlpha = 0.08 + rnd() * 0.12; g.lineWidth = 0.6 + rnd() * 1.3;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 8, y + Math.sin(a) * l * 0.5 + rnd() * 8, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
}, { repeat: [1.5, 1] });

/** Painted gallery wall: uneven paint, filled holes, and scuffs that gather near the floor. */
export const plaster = () => make("plaster", 2048, 1024, (g, w, h) => {
  g.fillStyle = "#f5f2ea"; g.fillRect(0, 0, w, h);
  blotches(g, w, h, ["#eeeadf", "#fbf8f0", "#ebe7dc"], 60, 120, 380, 0.16);
  blotches(g, w, h, ["#fbf9f2", "#efebe1"], 14, 12, 34, 0.35); // spackled patches
  for (let i = 0; i < 26; i++) { // filled nail holes
    g.fillStyle = i % 3 ? "#d8d3c6" : "#aaa598";
    g.globalAlpha = 0.16 + rnd() * 0.2;
    g.beginPath(); g.arc(rnd() * w, h * (0.12 + rnd() * 0.7), 0.8 + rnd() * 1.5, 0, Math.PI * 2); g.fill();
  }
  g.lineCap = "round";
  for (let i = 0; i < 80; i++) { // scuffs, mostly low on the wall
    const x = rnd() * w, y = h - Math.pow(rnd(), 2.4) * h * 0.72, l = 5 + rnd() * 42, a = (rnd() - 0.5) * 0.9;
    g.strokeStyle = i % 4 ? "#8f8a7f" : "#c4beb0";
    g.globalAlpha = 0.04 + rnd() * 0.08; g.lineWidth = 0.7 + rnd() * 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
  const grime = g.createLinearGradient(0, h, 0, h * 0.88);
  grime.addColorStop(0, "rgba(112,106,94,0.16)");
  grime.addColorStop(0.3, "rgba(125,119,106,0.05)");
  grime.addColorStop(1, "rgba(125,119,106,0)");
  g.fillStyle = grime; g.fillRect(0, h * 0.88, w, h * 0.12);
}, { repeat: [1, 1] });

/** Fine orange-peel roller texture for the wall surface. */
export const plasterBump = () => make("plaster-bump", 512, 512, (g, w, h) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) {
    const r = 0.7 + rnd() * 1.5;
    g.fillStyle = i % 2 ? "#a0a0a0" : "#606060";
    g.globalAlpha = 0.1 + rnd() * 0.22;
    g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}, { repeat: [5, 3] });

export const breadboard = () => make("breadboard", 256, 96, (g, w, h) => {
  g.fillStyle = "#f2f0ea"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#c33"; g.fillRect(0, 4, w, 2); g.fillStyle = "#33c"; g.fillRect(0, h - 6, w, 2);
  g.fillStyle = "#555";
  for (let x = 6; x < w; x += 6) { for (let y = 12; y < 42; y += 6) g.fillRect(x, y, 2, 2); for (let y = 54; y < 84; y += 6) g.fillRect(x, y, 2, 2); }
  g.fillStyle = "#ddd"; g.fillRect(0, 46, w, 4);
});

// Thermal-printer receipt roll with dithered faces.
export const receipt = () => make("receipt", 64, 512, (g, w, h) => {
  g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, w, h);
  for (let y = 6; y < h; y += 40) {
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 14;
      g.fillStyle = "rgba(20,20,20," + (0.25 + rnd() * 0.5) + ")";
      g.fillRect(w / 2 + Math.cos(a) * r * 0.85, y + 17 + Math.sin(a) * r, 1.4, 1.4);
    }
    g.fillStyle = "#222"; g.fillRect(w / 2 - 6, y + 13, 3, 3); g.fillRect(w / 2 + 3, y + 13, 3, 3);
  }
}, { repeat: [1, 1] });

// TV static for the channel switch.
export function noiseCanvas() {
  const c = document.createElement("canvas");
  c.width = 96; c.height = 54;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  const g = c.getContext("2d")!;
  const img = g.createImageData(96, 54);
  return {
    texture: t,
    update() {
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0);
      t.needsUpdate = true;
    },
  };
}
