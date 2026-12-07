// Builds content/projects.json + content/pages.json from the Cargo export, and copies the
// referenced media into public/media (images resized to max 2000px with macOS `sips`,
// large videos re-encoded with `avconvert`). Run: npm run content
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, statSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const EXPORT = "cargo-export";
const OUT_MEDIA = "public/media";
mkdirSync(OUT_MEDIA, { recursive: true });
mkdirSync("content", { recursive: true });

const manifest = JSON.parse(readFileSync(`${EXPORT}/media-manifest.json`, "utf8"));
const grid = JSON.parse(readFileSync(`${EXPORT}/projects.json`, "utf8"));
const byFile = Object.fromEntries(Object.values(manifest).filter((m) => m.file).map((m) => [m.file, m]));

// ---- Editorial layer: how each project is presented on the new site -------------------
const SECTIONS = {
  installation: ["polaroid", "landline", "rock-and-log", "clock-and-pond", "gameboy", "say-it-back", "cassi", "djm", "video-installation"],
  earlier: ["theyll-definitely-remember", "mom-and-i"],
  education: ["edu"],
  web: ["web"],
  design: ["design"],
};
const META = {
  polaroid: { materials: "PLA, Raspberry Pi, thermal printer, aerosols", tools: "Rhino3D · Python · OpenCV", year: 2026 },
  landline: { materials: "Analog phone, electret mic, Raspberry Pi", tools: "Python · conversational AI", year: 2026 },
  "rock-and-log": { materials: "Plywood, PLA, flock, IR transmitter/receiver, ESP32, Jetson Orin Nano", tools: "Rhino3D · ShopBot CNC · Illustrator · C++", year: 2026 },
  "clock-and-pond": { materials: "Ceramic plates, OLED & LCD screens, PLA", tools: "ProtoMax waterjet · Procreate", year: 2026 },
  gameboy: { video: "GAMEGIRL.mp4", materials: "SLA resin, acrylic, ESP32, LCD display", tools: "Rhino3D · C++", year: 2025 },
  "say-it-back": { summary: "A collection of three sculptural machines: ORIENTATION LOCK, TOUCH ID and HAPPY TO SEE ME, small devices for missing, measuring and greeting the people we love.", materials: "Plywood, PLA, acrylic, accelerometer, laser-etched cardstock", tools: "Rhino3D · OpenCV · CircuitPython · C++", year: 2025 },
  cassi: { title: "CASSI", summary: "A Companion for Anti Social-Sexual Individuals: a fine-tuned ResNet50 network watches through a built-in camera and judges faces, answering with its light-up face.", materials: "3D-printed PVA, synthetic hair, Jetson Nano, camera", tools: "ResNet50 · OpenCV", year: 2025 },
  djm: { summary: "An installation on the ghost in the machine: the empathy we project onto technology, and what makes us sentient.", materials: "Interactive installation", tools: "Python · NLTK", year: 2025 },
  "video-installation": { summary: "i could only exist in (2023) and DISEUSE (2024): video installations on an identity without precedent, and on writing as a way to keep living.", cover: "https://i.ytimg.com/vi/ZOXxFUA6RCo/hqdefault.jpg", materials: "Video installation", tools: "TouchDesigner · After Effects · Animate", year: 2024 },
  "theyll-definitely-remember": { cover: "https://i.ytimg.com/vi/TdY1STwlnLc/hqdefault.jpg", materials: "Mixed-media animated film, 9:55", tools: "Animate · Dragonframe · After Effects", year: 2024 },
  "mom-and-i": { materials: "AI-generated collage", tools: "Early diffusion models", year: 2023 },
  edu: { summary: "Workshops and interactive builds teaching physical computing and electronics to teens at Artists for Humanity.", materials: "Workshops & interactive builds", tools: "Arduino · TinkerCAD · Rhino3D · Figma", year: 2026 },
  web: { summary: "Websites and platforms, from the SMFA Media Stockroom catalogue to a full-stack song-rating platform.", materials: "Websites & platforms", tools: "React · TypeScript · WordPress · PHP/SQL", year: 2026 },
  design: { summary: "Logo, merchandise and print design for Tufts and SMFA programs and student organizations.", materials: "Logo, merch & print design", tools: "Illustrator", year: 2025 },
};
const sectionOf = (slug) => Object.entries(SECTIONS).find(([, s]) => s.includes(slug))?.[0];

// ---- Media copying ---------------------------------------------------------------------
const used = new Set();
function useMedia(file) {
  if (!file || used.has(file)) return;
  used.add(file);
  const src = `${EXPORT}/media/${file}`;
  const dst = `${OUT_MEDIA}/${file}`;
  if (!existsSync(src)) { console.warn("MISSING", file); return; }
  if (existsSync(dst)) return;
  const ext = path.extname(file).toLowerCase();
  if ([".jpg", ".jpeg", ".png"].includes(ext)) {
    execFileSync("sips", ["-Z", "2000", src, "--out", dst], { stdio: "ignore" });
  } else if (ext === ".mp4" && statSync(src).size > 8e6) {
    const tmp = dst.replace(/\.mp4$/, ".m4v");
    execFileSync("avconvert", ["-s", src, "-p", "PresetAppleM4VWiFi", "-o", tmp, "--replace"], { stdio: "ignore" });
    renameSync(tmp, dst);
  } else {
    copyFileSync(src, dst);
  }
}

// ---- Markdown cleanup ------------------------------------------------------------------
function readPage(slug) {
  const raw = readFileSync(`${EXPORT}/pages/${slug}.md`, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n\n?([\s\S]*)$/);
  return m ? m[2] : raw;
}
function cleanBody(md) {
  let s = md
    .replace(/\[\(leftwards-arrow icon\)\]\(#\)\s*/g, "")
    .replace(/\((github|linkedin|instagram) icon\)/g, "")
    .replace(/https:\/\/freight\.cargo\.site\/m\/[A-Z0-9]+\/([^)\s]+)/g, (_, f) => { useMedia(f); return `/media/${f}`; })
    .replace(/\]\(\.\.\/media\/([^)]+)\)/g, (_, f) => { useMedia(f); return `](/media/${f})`; });
  // Unwrap links that wrap whole image blocks (Cargo linked images): keep the images.
  s = s.replace(/\[([^\[\]]*?!\[[\s\S]*?)\]\((?:[a-z0-9-]+|#)\)/g, "$1");
  return s.trim();
}

// ---- Projects ----------------------------------------------------------------------------
const order = [...SECTIONS.installation, ...SECTIONS.earlier, ...SECTIONS.education, ...SECTIONS.web, ...SECTIONS.design];
const projects = order.map((slug) => {
  const g = grid.find((p) => p.slug === slug);
  let body = cleanBody(readPage(slug));
  // Videos Cargo embedded by URL (not by media hash) are lost in the markdown export; re-attach them.
  if (META[slug]?.video) { useMedia(META[slug].video); body += `\n\n<!-- row -->\n\n<!-- column span=12 -->\n[Video](/media/${META[slug].video})\n`; }
  const thumbs = (g?.thumbnails ?? []).filter((t) => t.startsWith("media/")).map((t) => t.slice(6));
  thumbs.forEach(useMedia);
  // First paragraph of real prose = statement for cards.
  const prose = body.split(/\n\s*\n/).map((p) => p.replace(/<!--.*?-->/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/[*_#>]/g, "").replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 60 && !p.startsWith("["));
  return {
    slug,
    title: g?.title ?? slug,
    dateLabel: g?.date_label ?? "",
    section: ["installation", "earlier"].includes(sectionOf(slug)) ? "art" : "professional",
    group: sectionOf(slug),
    covers: thumbs.map((t) => `/media/${t}`),
    summary: prose[0] ?? "",
    ...META[slug],
    cover: META[slug]?.cover ?? (thumbs[0] ? `/media/${thumbs[0]}` : null),
    body,
  };
});

// ---- Info pages --------------------------------------------------------------------------
const pages = Object.fromEntries(["information", "cv"].map((slug) => [slug, cleanBody(readPage(slug))]));

// ---- Media dimensions for next/image -------------------------------------------------------
const media = {};
for (const f of used) {
  const m = byFile[f];
  if (m?.width && m?.height) media[`/media/${f}`] = { w: m.width, h: m.height };
}

writeFileSync("content/projects.json", JSON.stringify(projects, null, 1));
writeFileSync("content/pages.json", JSON.stringify(pages, null, 1));
writeFileSync("content/media.json", JSON.stringify(media, null, 1));

// ---- Verify every referenced /media file exists ---------------------------------------------
const refs = new Set(JSON.stringify({ projects, pages }).match(/\/media\/[^)"\s\\]+/g));
const missing = [...refs].filter((r) => !existsSync(`public${decodeURI(r)}`));
console.log(`projects: ${projects.length}, media copied: ${used.size}, refs: ${refs.size}, missing: ${missing.length}`);
if (missing.length) console.log(missing);
