// Draws the low-fidelity lawn behind the rooms: public/grass.png, a small pixel tile that repeats without a seam.
//   node scripts/make-grass.mjs
import sharp from "sharp";

const N = 192;
const GREENS = ["#2f5a26", "#37662b", "#417333", "#4a803a", "#568c41", "#66984a"].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
let seed = 20261130;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const wrap = (v) => ((Math.round(v) % N) + N) % N;

// Soft patches of lighter and darker lawn. Whole waves across the tile keep the edges matching.
const waves = Array.from({ length: 7 }, () => ({ x: Math.round(rnd() * 6 - 3), y: Math.round(rnd() * 6 - 3), o: rnd() * 6.3 }));
const tone = Float32Array.from({ length: N * N }, (_, i) => {
  const x = i % N, y = Math.floor(i / N);
  return 2 + (waves.reduce((s, w) => s + Math.sin(((x * w.x + y * w.y) / N) * Math.PI * 2 + w.o), 0) / waves.length) * 0.9;
});
// Blades: short strokes leaning either way, dark at the root and light at the tip.
for (let i = 0; i < 5200; i++) {
  const x = rnd() * N, y = rnd() * N, len = 2 + rnd() * 5, lean = (rnd() - 0.5) * 1.1, lift = (rnd() - 0.45) * 1.7;
  for (let t = 0; t < len; t++) {
    const at = wrap(y - t) * N + wrap(x + lean * t);
    tone[at] = tone[at] * 0.55 + (2.1 + lift + (t / len - 0.4) * 1.6) * 0.45;
  }
}
const px = Buffer.alloc(N * N * 3);
tone.forEach((v, i) => GREENS[Math.max(0, Math.min(GREENS.length - 1, Math.round(v + (rnd() - 0.5) * 0.7)))].forEach((c, k) => { px[i * 3 + k] = c; }));
const { size } = await sharp(px, { raw: { width: N, height: N, channels: 3 } }).png({ palette: true, colours: GREENS.length, dither: 0, effort: 10 }).toFile("public/grass.png");
console.log(`public/grass.png ${(size / 1000).toFixed(1)} KB`);
