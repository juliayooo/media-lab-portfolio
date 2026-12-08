// Writes one Markdown doc per lab tab (../TANGIBLEMEDIAPROJS.md, ../FUTURESKETCHESPROJS.md) from the site's own
// content, so the docs always match what the site shows. Run from the project folder: node scripts/build-lab-docs.mjs
// Edit the site (content/labs/*.ts, content/projects.json), then run this; or edit a doc and ask for the site to be updated.
import fs from "node:fs";
import path from "node:path";

const OUT = {
  "tangible-media": "../TANGIBLEMEDIAPROJS.md",
  "future-sketches": "../FUTURESKETCHESPROJS.md",
};

const projects = JSON.parse(fs.readFileSync("content/projects.json", "utf8"));

/** Reads a lab file (TypeScript with one object literal) without a TypeScript compiler. */
function loadLab(file) {
  const src = fs.readFileSync(file, "utf8")
    .replace(/^import type .*$/m, "")
    .replace(/^const (\w+): Lab =/m, "const $1 =")
    .replace(/^export default (\w+);\s*$/m, "return $1;");
  return new Function(src)();
}

const labs = fs.readdirSync("content/labs").filter((f) => f.endsWith(".ts")).map((f) => loadLab(path.join("content/labs", f)));

/** The work as this lab shows it: overrides applied, hidden rows dropped. */
function labProject(lab, slug) {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project ${slug}`);
  const hide = lab.hideRows?.[slug];
  const body = hide ? p.body.split("<!-- row -->").filter((r) => !hide.some((h) => r.includes(h))).join("<!-- row -->") : p.body;
  return { ...p, ...lab.overrides?.[slug], body };
}

const file = (src) => (src.startsWith("/media/") ? src.slice(7) : src);
const tidy = (s) => s.replace(/\*{2,3}|\s\*\s|\\$/g, " ").replace(/[ \t]+/g, " ").trim();

/** The page body (Cargo-style rows and columns) as the doc's Row / Image / quote list. */
function pageContent(body) {
  const out = [];
  let n = 0;
  for (const row of body.split("<!-- row -->")) {
    const cols = row.split(/<!-- column[^>]*-->/).map((c) => c.trim()).filter(Boolean);
    if (!cols.length) continue;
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
        const embed = line.match(/^\s*\[(▶ Video: [^\]]*|Embed|Video)\]\(([^)]+)\)\s*$/);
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
  return out.join("\n");
}

function work(lab, slug) {
  const p = labProject(lab, slug);
  const still = fs.existsSync(`public/models/${slug}.png`);
  const note = lab.notes[slug];
  return [
    `#### ${p.title}`,
    "",
    `Page: /${lab.slug}/${slug}`,
    "",
    `- **Title:** ${p.title}`,
    `- **Date:** ${p.dateLabel}`,
    `- **Materials:** ${p.materials ?? ""}`,
    `- **Tools:** ${p.tools ?? ""}`,
    `- **Summary:** ${p.summary}`,
    `- **${lab.name}:** ${note ? note.join("\n\n  ") : "_(not written yet)_"}`,
    `- **Cover image** (on its card): \`${p.cover ? file(p.cover) : "none"}\``,
    `- **3D model still** (above the materials list): ${still ? `\`models/${slug}.png\`` : "none"}`,
    "",
    "**Page content**",
    "",
    pageContent(p.body),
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
    "This doc mirrors the site. Its sections are the tab's categories, in order; each work lists the fields shown on its card and page, then the page's photo and text rows.",
    "",
    "**Intro** (under the tab's heading)",
    "",
    lab.lead ?? "",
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
  ];
  lab.categories.forEach((c, i) => {
    lines.push(`## ${String(i + 1).padStart(2, "0")} — ${c.title}`, "");
    for (const g of c.groups) {
      if (g.title) {
        lines.push(`### ${g.title}`, "");
        if (g.intro) lines.push(...g.intro.flatMap((p) => [p, ""]));
        if (g.photos) lines.push("Installation photos:", "", ...g.photos.map((ph) => `- Image: \`${file(ph.src)}\``), "");
      }
      for (const slug of g.works) lines.push(work(lab, slug));
    }
  });
  const out = OUT[lab.slug] ?? `../${lab.slug.toUpperCase().replace(/-/g, "")}PROJS.md`;
  fs.writeFileSync(out, lines.join("\n").replace(/\n{3,}/g, "\n\n"));
  console.log("wrote", out);
}
