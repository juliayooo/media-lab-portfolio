// Turns the Cargo site's own markup (cargo-export/live.json, copied from juliayoo.com) into the plain HTML the 2D
// site shows: content/cargo.json. Cargo's custom tags become ordinary ones, and images come from public/media,
// with smaller copies made here in public/cargo (so pages never wait for images to be resized on request).
//   node scripts/build-cargo.mjs
import fs from "node:fs";
import sharp from "sharp";

const live = JSON.parse(fs.readFileSync("cargo-export/live.json", "utf8"));
const media = JSON.parse(fs.readFileSync("content/media.json", "utf8"));
const projects = JSON.parse(fs.readFileSync("content/projects.json", "utf8"));
const section = Object.fromEntries(projects.map((p) => [p.slug, p.section]));

// Which file each of Cargo's image ids is.
const files = {};
for (const f of fs.readdirSync("cargo-export/pages").filter((f) => f.endsWith(".html")))
  for (const m of fs.readFileSync(`cargo-export/pages/${f}`, "utf8").matchAll(/hash="([^"]+)" data-local-src="([^"]+)"/g)) files[m[1]] = m[2];

const attrs = (s) => Object.fromEntries([...s.matchAll(/([a-z-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? ""]));
const esc = (s) => s.replace(/&(?!amp;)/g, "&amp;").replace(/"/g, "&quot;");
const length = (g) => (/^[\d.]+$/.test(g) ? `${g}rem` : g);
const rem = (g) => length(g).replace(/([\d.]+)rem/, "calc(var(--rem) * $1)");

function link(href) {
  if (/^https?:|^mailto:/.test(href)) return href;
  if (section[href]) return `/${section[href]}/${href}`;
  return "/";
}

const SIZES = [384, 828, 1600];
const copies = new Map(); // every resized copy to make: file name -> where from, and how wide
function picture(src, width, credit = "") {
  const d = media[src];
  if (!d) throw new Error(`no size known for ${src}`);
  const said = credit ? ` title="${esc(credit)}" data-credit="${esc(credit)}"` : "";
  const base = `alt="${esc(credit)}"${said} width="${d.w}" height="${d.h}" loading="lazy" decoding="async" data-full="${esc(src)}"`;
  if (/\.(gif|svg)$/i.test(src)) return `<img src="${esc(src)}" ${base}>`;
  const stem = src.split("/").pop().replace(/[^\w-]+/g, "-");
  const widths = [...SIZES.filter((w) => w < d.w), ...(d.w <= SIZES.at(-1) ? [d.w] : [])];
  const at = (w) => { copies.set(`${stem}-${w}.webp`, { src, w }); return `/cargo/${stem}-${w}.webp`; };
  return `<img src="${at(widths[Math.min(1, widths.length - 1)])}" srcset="${widths.map((w) => `${at(w)} ${w}w`).join(", ")}" sizes="(max-width: 700px) 100vw, ${Math.ceil(((width || 1440) / 1440) * 100)}vw" ${base}>`;
}

const text = (html) => html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

function item(raw, inner, widths, credits) {
  const a = attrs(raw);
  const file = a.src?.includes(".mp4") ? `/media/${a.src.split("/").pop()}` : a.src?.includes("figma") ? a.src : files[a.hash];
  if (!file) throw new Error(`unknown media ${a.hash}`);
  const yt = file.match(/(?:youtu\.be\/|v=)([\w-]{11})/);
  let body;
  if (yt) body = `<span class="c-frame"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0" title="Video" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe></span>`;
  else if (file.includes("figma.com")) body = `<span class="c-frame"><iframe src="${esc(file)}" title="Figma presentation" loading="lazy" allowfullscreen></iframe></span>`;
  else if (/\.mp4$/.test(file)) body = `<video src="${esc(file)}" controls playsinline preload="metadata"></video>`;
  else {
    // On project pages a photo's caption is its credit: it goes into the alt text and shows when the photo is opened.
    const credit = credits ? text(inner.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? "") : "";
    if (credit) inner = inner.replace(/<figcaption[\s\S]*?<\/figcaption>/, "");
    body = picture(`/media/${file.split("/").pop()}`, widths[a.hash], credit);
  }
  if (a.href) body = `<a href="${esc(link(a.href))}"${a.target ? ' target="_blank" rel="noreferrer"' : ""}>${body}</a>`;
  const style = [];
  if (a["limit-by"] === "height") style.push(`--tall:${rem(a.scale)}`);
  else if (a.scale) style.push(`width:${a.scale}`);
  if (a["grid-span"]) style.push(`--span:${a["grid-span"]}`);
  const cls = `c-media${/zoomable/.test(a.class ?? "") ? " c-zoom" : ""}${a["limit-by"] === "height" ? " c-tall" : ""}`;
  return `<span class="${cls}"${style.length ? ` style="${style.join(";")}"` : ""}>${body}${inner.replace(/<figcaption[^>]*>/g, '<span class="caption">').replace(/<\/figcaption>/g, "</span>")}</span>`;
}

// Even rows: pictures side by side share one height and fill their space. Each line holds at most three, split as
// evenly as possible (4 → 2 + 2); app/globals.css (.strip-line) keeps a line from growing taller than the screen.
const lines = (items, most = 3) => {
  const count = Math.ceil(items.length / most), out = [];
  for (let i = 0, at = 0; i < count; i++) { const n = Math.ceil((items.length - at) / (count - i)); out.push(items.slice(at, at + n)); at += n; }
  return out;
};
const PIC = /<span class="c-media[^"]*"[^>]*>((?:<a [^>]*>)?<img [^>]*>(?:<\/a>)?)<\/span>/g;
/** The pictures in a stretch of markup made of nothing else, or null. */
function picsOf(html) {
  if (/<(iframe|video)\b/.test(html)) return null;
  const pics = [...html.matchAll(PIC)].map((m) => ({ html: m[1], w: +m[1].match(/ width="(\d+)"/)[1], h: +m[1].match(/ height="(\d+)"/)[1] }));
  return pics.length && !text(html.replace(PIC, "")) ? pics : null;
}
const strip = (pics) => lines(pics).map((line) =>
  `<div class="strip-line" style="--a:${line.reduce((n, p) => n + p.w / p.h, 0).toFixed(4)};--n:${line.length}">${line.map((p) => `<span class="strip-item" style="--r:${(p.w / p.h).toFixed(4)}">${p.html}</span>`).join("")}</div>`).join("");

/** On project pages: neighbouring picture-only columns join into one strip of even rows. */
function justify(units, cols) {
  const out = [];
  for (const u of units) {
    const pics = picsOf(u.content), last = out.at(-1);
    if (pics && last?.pics) { last.pics.push(...pics); last.span += u.span; }
    else out.push({ ...u, pics });
  }
  return out.map((u) => u.pics
    ? `<div class="c-unit c-strip" style="--span:${Math.min(u.span, cols)}">${strip(u.pics)}</div>`
    : `<div class="c-unit" style="--span:${u.span}">${u.content.trim()}</div>`).join("");
}

function convert(html, widths = {}, page = false) {
  let out = html.replace(/<media-item([^>]*)>([\s\S]*?)<\/media-item>/g, (_, a, inner) => item(a, inner, widths, page));
  // A gallery of nothing but pictures becomes plain pictures here, so the column around it lays them out evenly.
  if (page) out = out.replace(/<gallery-grid[^>]*>([\s\S]*?)<\/gallery-grid>/g, (whole, inner) => (picsOf(inner) ? inner.replace(/--span:\d+;?/g, "") : whole));
  // A plural credit ("Photos courtesy …") covers every picture in its row.
  if (page) out = out.replace(/<column-set[\s\S]*?<\/column-set>/g, (set) => {
    const plural = set.match(/data-credit="(Photos\b[^"]*)"/)?.[1];
    return plural ? set.replace(/<img (?![^>]*data-credit)/g, `<img title="${plural}" data-credit="${plural}" `).replace(/ alt=""/g, ` alt="${plural}"`) : set;
  });
  out = out.replace(/<column-set([^>]*)>([\s\S]*?)<\/column-set>/g, (_, raw, inner) => {
    const a = attrs(raw);
    const units = [...inner.matchAll(/<column-unit([^>]*)>/g)].map((m) => attrs(m[1]));
    const even = units.every((u) => !u.span);
    const g = a.gutter ?? "1rem";
    const style = `--cols:${even ? units.length : 12};--g:${rem(g)};--mg:${rem(a["mobile-gutter"] ?? g)}`;
    const cls = `c-set${a["mobile-stack"] === "false" ? "" : " c-stack"}${a["mobile-hide-empty"] === "false" ? "" : " c-hide-empty"}`;
    const body = page
      ? justify([...inner.matchAll(/<column-unit([^>]*)>([\s\S]*?)<\/column-unit>/g)].map((m) => ({ span: +(attrs(m[1]).span ?? 1), content: m[2] })), even ? units.length : 12)
      : inner.replace(/<column-unit([^>]*)>([\s\S]*?)<\/column-unit>/g, (_, u, content) => {
        const span = attrs(u).span;
        return `<div class="c-unit"${span ? ` style="--span:${span}"` : ""}>${content.trim()}</div>`;
      });
    return `<div class="${cls}" style="${style}">${body}</div>`;
  });
  out = out.replace(/<gallery-grid([^>]*)>([\s\S]*?)<\/gallery-grid>/g, (_, raw, inner) => {
    const a = attrs(raw);
    // As on Cargo, an image too wide for what's left of its row takes just that space.
    let used = 0;
    inner = inner.replace(/--span:(\d+)/g, (_, n) => {
      const left = a.columns - used, span = Math.min(+n, left);
      used = (used + span) % a.columns;
      return `--span:${span}`;
    });
    return `<div class="c-grid" style="--cols:${a.columns};--mcols:${a["mobile-columns"]};--g:${rem(a.gutter)};--mg:${rem(a["mobile-gutter"])}">${inner}</div>`;
  });
  out = out.replace(/<text-icon icon="([^"]+)"[^>]*><\/text-icon>/g, (_, name) => `<span class="c-icon c-icon-${name}" aria-hidden="true">${live.icons[name].replace(/ draggable="true"| part="[^"]*"| xmlns="[^"]*"/g, "").replace(/\s+/g, " ")}</span>`);
  // Links: to this site's own addresses, safe in new tabs, and named when they hold only an icon. Empty ones are dropped.
  out = out.replace(/<a([^>]*)>([\s\S]*?)<\/a>/g, (whole, raw, inner) => {
    const a = attrs(raw);
    if (a.href === undefined || /rel="noreferrer"/.test(raw)) return whole;
    if (!inner.trim()) return "";
    const text = inner.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, "").trim();
    const icon = inner.match(/c-icon-([a-z-]+)/)?.[1];
    const name = !text && icon ? ` aria-label="${icon === "leftwards-arrow" ? "Back to all projects" : icon}"` : "";
    return `<a href="${esc(link(a.href))}"${a.class ? ` class="${a.class.replace(/\bactive\b/, "").trim()}"` : ""}${a.style ? ` style="${a.style}"` : ""}${a.target ? ' target="_blank" rel="noreferrer"' : ""}${name}>${inner}</a>`;
  });
  return out;
}

const result = {
  header: convert(live.header),
  footer: convert(live.footer),
  home: live.home.map((s) => convert(s.html, s.widths)),
  pages: Object.fromEntries(Object.entries(live.pages).map(([slug, p]) => [slug, convert(p.html, p.widths, true)])),
};
for (const html of [result.header, result.footer, ...result.home, ...Object.values(result.pages)]) {
  const odd = html.match(/<(media-item|column-|gallery-|text-icon|script|figcaption)[^>]*|\son\w+=|javascript:|freight\.cargo/);
  if (odd) throw new Error(`not converted: ${odd[0]}`);
}
fs.writeFileSync("content/cargo.json", JSON.stringify(result, null, 1) + "\n");
fs.rmSync("public/cargo", { recursive: true, force: true });
fs.mkdirSync("public/cargo", { recursive: true });
let bytes = 0;
for (const [name, { src, w }] of copies) {
  const { size, width, height } = await sharp(`public${src}`).rotate().resize({ width: w }).webp({ quality: 80 }).toFile(`public/cargo/${name}`);
  const d = media[src];
  if (Math.abs(height / width - d.h / d.w) > 0.01) throw new Error(`${src} came out the wrong shape`);
  bytes += size;
}
console.log(`public/cargo: ${copies.size} images, ${(bytes / 1e6).toFixed(1)} MB`);
console.log(`content/cargo.json: ${Object.keys(result.pages).length} pages, ${(fs.statSync("content/cargo.json").size / 1000).toFixed(0)} KB`);
