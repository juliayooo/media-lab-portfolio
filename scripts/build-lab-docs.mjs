// Writes one Markdown doc per lab tab (../TANGIBLEMEDIAPROJS.md, ../FUTURESKETCHESPROJS.md), and ../ABOUTCV.md, from the site's own
// content, so the docs always match what the site shows. Run from the project folder: node scripts/build-lab-docs.mjs (add --about to also rewrite ../ABOUTCV.md)
// Edit the site (content/labs/*.ts, content/projects.json), then run this; or edit a doc and ask for the site to be updated.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const OUT = {
  "tangible-media": "../TANGIBLEMEDIAPROJS.md",
  "future-sketches": "../FUTURESKETCHESPROJS.md",
};

const projects = JSON.parse(fs.readFileSync("content/projects.json", "utf8"));

/** Loads a lab file (TypeScript) with the project's TypeScript compiler, following its relative imports. */
const require = createRequire(import.meta.url);
const ts = require("typescript");
const loaded = new Map();
function loadTs(file) {
  file = path.resolve(file.endsWith(".ts") ? file : `${file}.ts`);
  if (loaded.has(file)) return loaded.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const module = { exports: {} };
  const req = (spec) => {
    if (!spec.startsWith(".")) throw new Error(`${file}: only relative imports are supported (${spec})`);
    return loadTs(path.join(path.dirname(file), spec));
  };
  new Function("exports", "require", "module", js)(module.exports, req, module);
  loaded.set(file, module.exports);
  return module.exports;
}

// Lab files export a default lab; other files in the folder (e.g. visitors.ts) are skipped.
const labs = fs.readdirSync("content/labs").filter((f) => f.endsWith(".ts"))
  .map((f) => loadTs(path.join("content/labs", f)).default)
  .filter((l) => l?.slug && l.categories);

/** Drops body lines containing any of `hide`, then any column left with nothing in it.
 *  A dropped column's width goes to the last picture column in its row, so the pictures grow into the space. */
const withoutText = (body, hide) =>
  body.split("<!-- row -->").map((row) => {
    const parts = row.split(/(<!-- column[^>]*-->)/);
    const keep = (t) => t.split("\n").filter((l) => !hide.some((h) => l.includes(h))).join("\n");
    const cols = [];
    let freed = 0;
    for (let i = 1; i < parts.length; i += 2) {
      const text = keep(parts[i + 1] ?? "");
      if (text.replace(/[\s\\]/g, "")) cols.push({ marker: parts[i], text });
      else freed += Number(parts[i].match(/span=(\d+)/)?.[1] ?? 0);
    }
    const pic = cols.findLastIndex((c) => c.text.includes("!["));
    const span = (m) => Number(m.match(/span=(\d+)/)?.[1]);
    if (freed && pic >= 0 && span(cols[pic].marker)) cols[pic].marker = `<!-- column span=${Math.min(12, span(cols[pic].marker) + freed)} -->`;
    return keep(parts[0]) + cols.map((c) => c.marker + c.text).join("");
  }).join("<!-- row -->");

/** The work as this lab shows it: overrides applied, hidden rows and text dropped (as lib/labs.ts does). */
function labProject(lab, slug) {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project ${slug}`);
  const hide = lab.hideRows?.[slug];
  let body = hide ? p.body.split("<!-- row -->").filter((r) => !hide.some((h) => r.includes(h))).join("<!-- row -->") : p.body;
  const text = lab.hideText?.[slug];
  if (text) body = withoutText(body, text);
  return { ...p, ...lab.overrides?.[slug], body };
}

const file = (src) => (src.startsWith("/media/") ? src.slice(7) : src);
const tidy = (s) => s.replace(/\*{2,3}|\s\*\s|\\$/g, " ").replace(/[ \t]+/g, " ").trim();
const norm = (s) => s.replace(/[^a-z0-9]/gi, "").toLowerCase();
const EMBED = /^\s*\[(▶ Video: [^\]]*|Embed|Video)\]\(([^)]+)\)\s*$/;

/** The body's rows of columns (raw text), as components/ProjectBody.tsx reads them. */
function rowsOf(body, strip) {
  const drop = new Set(strip.map((s) => s.toLowerCase().replace(/\s+/g, " ").trim()));
  const clean = body.split("\n").filter((l) => !drop.has(l.replace(/[*\\]/g, "").replace(/\s+/g, " ").trim().toLowerCase())).join("\n");
  return clean.replace(GITHUB, "").split("<!-- row -->")
    .map((row) => { const parts = row.split(/<!-- column[^>]*-->/); return parts.map((c) => c.trim()).filter(Boolean); })
    .filter((cols) => cols.length);
}
/** Same as trimIntro() in components/ProjectBody.tsx: drops the intro columns the page header already shows. */
function trimIntro(rows, summary) {
  if (!rows[0]) return rows;
  const plain = (c) => !c.includes("![") && !c.split("\n").some((l) => EMBED.test(l));
  const out = [...rows[0]];
  if (out[0] && plain(out[0]) && out[0].length < 120) out.shift();
  const i = out.findIndex((c) => plain(c) && c.length > 60);
  if (i >= 0 && summary && norm(out[i]).startsWith(norm(summary).slice(0, 60))) {
    out.splice(i, 1);
    if (out[i] && plain(out[i]) && out[i].length <= 130) out.splice(i, 1);
  }
  return out.length ? [out, ...rows.slice(1)] : rows.slice(1);
}
/** GitHub links: shown in the page header's Links, left out of the body (githubLinks in ProjectBody.tsx). */
const GITHUB = /\[\s*github\s*\]\((https?:\/\/github\.com\/[^)\s]+)\)/gi;
const githubLinks = (body) => [...new Set([...body.matchAll(GITHUB)].map((m) => m[1]))].map((url) => ({ label: "GitHub", url }));

/** Links (e.g. GitHub) from the first column of the intro row, which the page header shows (introLinks in ProjectBody.tsx). */
function introLinks(body) {
  const first = body.split("<!-- row -->").find((r) => r.trim())?.split(/<!-- column span=\w+ -->/).filter((c) => c.trim())[0] ?? "";
  return [...first.matchAll(/\[([^\]]+)\]\((https?:[^)]+)\)/g)].map((m) => ({ label: m[1].trim(), url: m[2] }));
}

/** The page body below the header, as the doc's Row / Image / quote list. */
function pageContent(p) {
  const art = p.section === "art";
  let rows = rowsOf(p.body, art ? [] : [p.title, p.dateLabel]);
  if (art) rows = trimIntro(rows, p.summary);
  const out = [];
  let n = 0;
  for (const cols of rows) {
    const items = [];
    for (const col of cols) {
      const text = [];
      const flush = () => {
        const lines = text.map(tidy);
        while (lines.length && !lines[0]) lines.shift();
        while (lines.length && !lines[lines.length - 1]) lines.pop();
        if (lines.length) items.push(lines.map((l) => (l ? `> ${l}` : ">")).join("\n"));
        text.length = 0;
      };
      for (const line of col.split("\n")) {
        const img = line.match(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/);
        const embed = line.match(EMBED);
        const caption = line.match(/^\*Caption:\*\s*(.*?)\s*$/);
        if (img) { flush(); items.push(`- Image: \`${file(img[1])}\``); }
        else if (embed) { flush(); items.push(`- ${embed[1] === "Embed" ? "Embed" : "Video"}: ${embed[2]}`); }
        else if (caption) { flush(); items.push(`  - Photo credit (shown when the photo is opened): ${caption[1]}`); }
        else text.push(line);
      }
      flush();
    }
    if (!items.length) continue;
    out.push(`##### Row ${++n}`, "", items.join("\n\n"), "");
  }
  return out.length ? out.join("\n") : "_(nothing below the header)_\n";
}

/** One work: its card on the tab, then its page from top to bottom. */
function work(lab, slug, index) {
  const p = labProject(lab, slug);
  const still = fs.existsSync(`public/models/${slug}.png`);
  const note = lab.notes[slug];
  const links = [...(p.section === "art" ? introLinks(p.body) : []), ...githubLinks(p.body)]
    .map((l) => (/^github$/i.test(l.label) ? { ...l, label: "GitHub" } : l))
    .filter((l, i, all) => all.findIndex((o) => o.url === l.url) === i);
  const short = p.summary && p.summary.length > 180 ? p.summary.slice(0, 178).trimEnd() + "…" : p.summary;
  return [
    `#### ${String(index + 1).padStart(2, "0")} · ${p.title}`,
    "",
    `Page: /${lab.slug}/${slug}`,
    "",
    "**Card** (on the tab)",
    "",
    `- **Cover image:** \`${p.cover ? file(p.cover) : "none"}\``,
    `- **Date · Materials:** ${p.dateLabel} · ${p.materials ?? ""}`,
    `- **Title:** ${p.title}`,
    `- **Summary:** ${(short ?? "").replace(/\s*\n\s*/g, " ")}`,
    `- **Tools:** ${p.tools ?? ""}`,
    "",
    "**Page header**",
    "",
    `Back link: ← ${lab.name}`,
    "",
    `Title: **${p.title}**`,
    "",
    "Summary:",
    "",
    ...(p.summary ?? "").split(/\n\s*\n/).flatMap((para) => [`> ${para.trim().replace(/\n/g, "\n> ")}`, ""]),
    `${lab.name} statement:`,
    "",
    ...(note ? note.flatMap((para) => [`> ${para.replace(/\n/g, "\n> ")}`, ""]) : ["_(not written yet)_", ""]),
    "Beside the text:",
    "",
    `- **${slug === "diseuse" ? "Render" : "Rhino render"}:** ${still ? `\`models/${slug}.png\`` : "none"}`,
    `- **Date:** ${p.dateLabel}`,
    ...(p.materials ? [`- **Materials:** ${p.materials}`] : []),
    ...(p.tools ? [`- **Tools:** ${p.tools}`] : []),
    ...(links.length ? [`- **Links:** ${links.map((l) => `[${l.label}](${l.url})`).join(" · ")}`] : []),
    "",
    "**Page content** (below the header)",
    "",
    pageContent(p),
    "---",
    "",
  ].join("\n");
}

for (const lab of labs) {
  const lines = [
    `# MIT Media Lab — ${lab.name}`,
    "",
    `The **${lab.name}** tab of the application site: /${lab.slug}`,
    "",
    "This doc mirrors the site, in the order the page shows it: the tab's header and visitor photos, then each category with its works. Each work lists its card on the tab, then its own page from top to bottom.",
    "",
    "## Contents",
    "",
    ...lab.categories.flatMap((c, i) => [
      `${i + 1}. **${c.title}**`,
      ...c.groups.flatMap((g) => g.works.map((s) => `   - ${g.title ? `${g.title}: ` : ""}${labProject(lab, s).title}`)),
    ]),
    "",
    "---",
    "",
    "## Tab header",
    "",
    "Selected works for",
    "",
    `**${lab.name}**`,
    "",
    ...(lab.leadLabel ? [`${lab.leadLabel}:`, ""] : []),
    lab.lead ? lab.lead.split(/\n\s*\n/).map((para) => `> ${para}`).join("\n\n") : "_(no intro)_",
    "",
    "## Visitor photos",
    "",
    "A strip of photos of people with the work, under the header. Credits show when a photo is opened.",
    "",
    ...(lab.visitors ?? []).map((v) => `- Image: \`${file(v.src)}\` (${v.alt}${v.credit ? `; credit: ${v.credit}` : ""})`),
    "",
    "---",
    "",
  ];
  let n = 0;
  lab.categories.forEach((c, i) => {
    const count = c.groups.reduce((s, g) => s + g.works.length, 0);
    lines.push(`## ${String(i + 1).padStart(2, "0")} — ${c.title} (${count} ${count === 1 ? "work" : "works"})`, "");
    for (const g of c.groups) {
      if (g.title) {
        lines.push(`### ${g.title}`, "");
        if (g.intro) lines.push(...g.intro.flatMap((p) => [p, ""]));
        if (g.photos) lines.push("Installation photos:", "", ...g.photos.map((ph) => `- Image: \`${file(ph.src)}\``), "");
        if (g.still) lines.push(`Rhino render (beside the photos): \`${g.still.src.slice(1)}\``, "");
      }
      for (const slug of g.works) lines.push(work(lab, slug, n++));
    }
  });
  const out = OUT[lab.slug] ?? `../${lab.slug.toUpperCase().replace(/-/g, "")}PROJS.md`;
  fs.writeFileSync(out, lines.join("\n").replace(/\n{3,}/g, "\n\n"));
  console.log("wrote", out);
}

// ---------- About & CV ----------
// ../ABOUTCV.md is often edited by hand, so it is only rewritten when asked: node scripts/build-lab-docs.mjs --about
if (!process.argv.includes("--about")) console.log("skipped ../ABOUTCV.md (pass --about to rewrite it from the site)");
else {
  const pages = JSON.parse(fs.readFileSync("content/pages.json", "utf8"));
  const cv = JSON.parse(fs.readFileSync("content/cv.json", "utf8"));
  const skills = new Function(
    fs.readFileSync("content/skills.ts", "utf8").replace(/^export const SKILLS:[^=]*=/m, "const SKILLS =") + "\nreturn SKILLS;",
  )();
  // Same reading of the bio as aboutBio() in lib/content.ts.
  const col = pages.information.split(/<!-- column span=6 -->/)[1]?.split(/<!-- column/)[0] ?? "";
  const bio = col.split(/\n\s*\n|  \n\s*  \n/).map((p) => p.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const about = fs.readFileSync("components/AboutContent.tsx", "utf8");
  const images = [...about.matchAll(/\{ src: "([^"]+)", alt: "([^"]*)"(?:, caption: "([^"]*)")? \}/g)];
  const site = fs.readFileSync("lib/content.ts", "utf8");
  const socials = [...site.matchAll(/\{ label: "([^"]+)", url: "([^"]+)" \}/g)];

  const lines = [
    "# About & CV",
    "",
    "The About (/about) and CV (/cv) pages of the application site. This doc mirrors the site.",
    "",
    "---",
    "",
    "## About",
    "",
    "### Bio",
    "",
    ...bio.flatMap((p) => [p, ""]),
    "### Skills & technologies",
    "",
    ...skills.map((g) => `- **${g.area}:** ${g.items.join(" · ")}`),
    "",
    "### Images (under the skills)",
    "",
    ...images.map(([, src, alt, cap]) => `- Image: \`${file(src)}\` (${alt}${cap ? `; caption: ${cap}` : ""})`),
    "",
    "### Links (in the header)",
    "",
    ...socials.map(([, label, url]) => `- ${label}: ${url}`),
    "",
    "---",
    "",
    "## CV",
    "",
    
    "",
  ];
  for (const sec of cv) {
    lines.push(`### ${sec.heading.replace("Exhibition", "Exhibitions")}`, "");
    for (const e of sec.entries) {
      const i = e.text.lastIndexOf("- ");
      const [title, where] = i > 0 ? [e.text.slice(0, i).trim(), e.text.slice(i + 2).trim()] : [e.text, ""];
      const link = e.links.find((l) => !/^\d{4}$/.test(l.label));
      lines.push(`- **${e.year ?? ""}** — ${link ? `[${title}](${link.url})` : title}${where ? ` · ${where}` : ""}`);
      if (e.detail) lines.push(`  - ${e.detail}`);
      for (const b of e.bullets ?? []) lines.push(`  - ${b}`);
      if (e.skills) lines.push(`  - *Skills and technologies: ${e.skills}*`);
    }
    lines.push("");
  }
  fs.writeFileSync("../ABOUTCV.md", lines.join("\n").replace(/\n{3,}/g, "\n\n"));
  console.log("wrote ../ABOUTCV.md");
}
