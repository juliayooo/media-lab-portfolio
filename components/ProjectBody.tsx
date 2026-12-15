import Image from "next/image";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { media } from "@/lib/content";
import { YouTube, Figma } from "./Embeds";
import Lightbox from "./Lightbox";

type Segment = { kind: "md"; text: string } | { kind: "youtube"; id: string; title: string } | { kind: "figma"; src: string } | { kind: "video"; src: string };
type Col = { span: number | null; segments: Segment[] };

const EMBED = /^\s*\[(▶ Video: [^\]]*|Embed|Video)\]\(([^)]+)\)\s*$/;

function toSegments(text: string): Segment[] {
  const out: Segment[] = [];
  let buf: string[] = [];
  const flush = () => { const t = buf.join("\n").trim(); if (t) out.push({ kind: "md", text: t }); buf = []; };
  for (const line of text.split("\n")) {
    const m = line.match(EMBED);
    if (!m) { buf.push(line); continue; }
    flush();
    const url = m[2];
    const yt = url.match(/(?:youtu\.be\/|v=)([\w-]{11})/);
    if (yt) out.push({ kind: "youtube", id: yt[1], title: m[1].replace("▶ Video: ", "") });
    else if (url.includes("figma.com")) out.push({ kind: "figma", src: url });
    else out.push({ kind: "video", src: url });
  }
  flush();
  return out;
}

const IMAGE = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g;

/** GitHub links in the body. The page header lists them under Links, so the body leaves them out. */
const GITHUB = /\[\s*github\s*\]\((https?:\/\/github\.com\/[^)\s]+)\)/gi;
export function githubLinks(body: string) {
  return [...new Set([...body.matchAll(GITHUB)].map((m) => m[1]))].map((url) => ({ label: "GitHub", url }));
}

/** Photo credits stay off the page: each caption moves into its image's alt text and shows when the image is opened.
 *  A plural credit ("Photos courtesy …") also goes to the row's other images. */
function withCredits(body: string) {
  return body.split(/(?=<!-- row -->)/).map((row) => {
    let plural = "";
    row = row.replace(/!\[[^\]]*\]\(([^)\s]+)\)((?:\s|\\)*)\*Caption:\*\s*(.*?)\s*$/gm, (_, src, gap, text) => {
      const credit = text.replace(/"/g, "”").trim();
      if (/^photos\b/i.test(credit)) plural = credit;
      return `![${credit}](${src} "${credit}")${gap.includes("\n") ? "\n" : ""}`;
    });
    row = row.replace(/^\*Caption:\*.*$/gm, "");
    if (plural) row = row.replace(/!\[[^\]]*\]\(([^)\s]+)\)/g, (_, src) => `![${plural}](${src} "${plural}")`);
    return row;
  }).join("");
}

/** Turns the Cargo export's `<!-- row -->` / `<!-- column span=N -->` markers into a 12-col grid. */
export function parseBody(body: string, strip: string[] = []): Col[][] {
  const drop = new Set(strip.map((s) => s.toLowerCase().replace(/\s+/g, " ").trim()));
  const clean = body
    .split("\n")
    .filter((l) => !drop.has(l.replace(/[*\\]/g, "").replace(/\s+/g, " ").trim().toLowerCase()))
    .join("\n");

  return withCredits(clean)

    .split(/<!-- row -->/)
    .map((row) => {
      const parts = row.split(/<!-- column span=(\w+) -->/);
      const cols: Col[] = [];
      if (parts[0].replace(GITHUB, "").trim()) cols.push({ span: 12, segments: toSegments(parts[0].replace(GITHUB, "")) });
      for (let i = 1; i < parts.length; i += 2) {
        const span = parts[i] === "auto" ? null : Number(parts[i]);
        const text = parts[i + 1] ?? "";
        const segments = toSegments(text.replace(GITHUB, ""));
        // A column that held only a GitHub link is dropped (the link moved to the header).
        if (!segments.length && GITHUB.test(text)) { GITHUB.lastIndex = 0; continue; }
        GITHUB.lastIndex = 0;
        cols.push({ span, segments });
      }
      const autos = cols.filter((c) => c.span === null).length;
      const fixed = cols.reduce((n, c) => n + (c.span ?? 0), 0);
      cols.forEach((c) => (c.span ??= Math.max(2, Math.floor((12 - fixed) / Math.max(autos, 1)) || Math.floor(12 / cols.length))));
      return cols;
    })
    .filter((cols) => cols.some((c) => c.segments.length));
}

type Pic = { src: string; alt: string; credit?: string; w: number; h: number };
/** The pictures in a column made of nothing else, or null. */
function picsOf(c: Col): Pic[] | null {
  if (!c.segments.length || !c.segments.every((s) => s.kind === "md")) return null;
  const text = textOf(c);
  const pics = [...text.matchAll(IMAGE)].map((m) => ({ src: m[2], alt: m[1], credit: m[3], ...media[m[2]] }));
  if (!pics.length || pics.some((p) => !p.w) || text.replace(IMAGE, "").replace(/[\s\\]/g, "")) return null;
  return pics;
}
/** Splits pictures into lines of at most three, as evenly as possible (4 → 2 + 2, 5 → 3 + 2). */
export function lines<T>(items: T[], most = 3): T[][] {
  const count = Math.ceil(items.length / most), out: T[][] = [];
  for (let i = 0, at = 0; i < count; i++) { const n = Math.ceil((items.length - at) / (count - i)); out.push(items.slice(at, at + n)); at += n; }
  return out;
}
type Block = { kind: "col"; col: Col; span: number } | { kind: "strip"; pics: Pic[]; span: number };
/** Neighbouring picture-only columns join into one strip, so their pictures share a height and fill the space. */
function blocks(cols: Col[]): Block[] {
  const out: Block[] = [];
  for (const col of cols) {
    const pics = picsOf(col), span = Math.min(col.span ?? 12, 12), last = out.at(-1);
    if (pics && last?.kind === "strip") { last.pics.push(...pics); last.span = Math.min(12, last.span + span); }
    else out.push(pics ? { kind: "strip", pics, span } : { kind: "col", col, span });
  }
  return out;
}

/** An opening row that leaves columns empty lets its strip of two or more pictures grow by up to three of them,
 *  so a short first strip (e.g. two photos in six columns) doesn't sit lopsided. */
function widenFirst(bs: Block[]): Block[] {
  const left = 12 - bs.reduce((n, b) => n + b.span, 0);
  const strip = bs.find((b) => b.kind === "strip" && b.pics.length >= 2);
  if (left > 0 && strip) strip.span += Math.min(left, 3);
  return bs;
}

function Strip({ pics }: { pics: Pic[] }) {
  return (
    <>
      {lines(pics).map((line, i) => (
        <div key={i} className="strip-line" style={{ "--a": line.reduce((n, p) => n + p.w / p.h, 0), "--n": line.length } as React.CSSProperties}>
          {line.map((p) => (
            <span key={p.src} className="strip-item" style={{ "--r": p.w / p.h } as React.CSSProperties}>
              <Image src={p.src} alt={p.credit ?? ""} title={p.credit} data-credit={p.credit} data-full={p.src} width={p.w} height={p.h}
                sizes={`(max-width: 700px) ${Math.round(100 / line.length)}vw, ${Math.round(60 / line.length)}vw`} unoptimized={p.src.endsWith(".gif")} />
            </span>
          ))}
        </div>
      ))}
    </>
  );
}

const plain = (c: Col) => c.segments.every((s) => s.kind === "md" && !s.text.includes("!["));
const textOf = (c: Col) => c.segments.map((s) => (s.kind === "md" ? s.text : "")).join(" ");
const norm = (s: string) => s.replace(/[^a-z0-9]/gi, "").toLowerCase();

/** Links (e.g. GitHub) from the first column of the intro row, which the page header shows instead. */
export function introLinks(body: string) {
  const first = body.split("<!-- row -->").find((r) => r.trim())?.split(/<!-- column span=\w+ -->/).filter((c) => c.trim())[0] ?? "";
  return [...first.matchAll(/\[([^\]]+)\]\((https?:[^)]+)\)/g)].map((m) => ({ label: m[1].trim(), url: m[2] }));
}

/** Drop the Cargo intro columns the new page header already shows (title/date, statement, short materials list). */
function trimIntro(rows: Col[][], summary: string) {
  const row = rows[0];
  if (!row) return rows;
  const out = [...row];
  if (out[0] && plain(out[0]) && textOf(out[0]).length < 120) out.shift();
  const i = out.findIndex((c) => plain(c) && textOf(c).length > 60);
  if (i >= 0 && summary && norm(textOf(out[i])).startsWith(norm(summary).slice(0, 60))) {
    out.splice(i, 1);
    if (out[i] && plain(out[i]) && textOf(out[i]).length <= 130) out.splice(i, 1);
  }
  return out.length ? [out, ...rows.slice(1)] : rows.slice(1);
}

const components: Components = {
  img: ({ src, title }) => {
    if (typeof src !== "string") return null;
    const dim = media[src];
    const isGif = src.endsWith(".gif");
    if (!dim) return <img src={src} alt={title ?? ""} title={title} data-credit={title} loading="lazy" />; // eslint-disable-line @next/next/no-img-element
    return (
      <Image src={src} alt={title ?? ""} title={title} data-credit={title} width={dim.w} height={dim.h} sizes="(max-width: 700px) 100vw, 50vw"
        unoptimized={isGif} data-full={src} />
    );
  },
  a: ({ href, children }) => {
    const ext = href?.startsWith("http");
    return <a href={href} target={ext ? "_blank" : undefined} rel={ext ? "noreferrer" : undefined}>{children}{ext ? " ↗" : ""}</a>;
  },
};

export default function ProjectBody({ body, strip, intro }: { body: string; strip?: string[]; intro?: string }) {
  let rows = parseBody(body, strip);
  if (intro !== undefined) rows = trimIntro(rows, intro);
  return (
    <Lightbox>
      {rows.map((cols, r) => (
        <div className="body-row" key={r}>
          {(r === 0 ? widenFirst(blocks(cols)) : blocks(cols)).map((b, i) => b.kind === "strip" ? (
            <div className="body-col strip" key={i} style={{ gridColumn: `span ${b.span}` }}><Strip pics={b.pics} /></div>
          ) : (
            <div className="body-col" key={i} style={{ gridColumn: `span ${b.span}` }}>
              {b.col.segments.map((s, j) =>
                s.kind === "md" ? <ReactMarkdown key={j} remarkPlugins={[remarkGfm]} components={components}>{s.text}</ReactMarkdown>
                : s.kind === "youtube" ? <YouTube key={j} id={s.id} title={s.title} />
                : s.kind === "figma" ? <Figma key={j} src={s.src} />
                : <video key={j} className="video" src={s.src} controls playsInline preload="metadata" />
              )}
            </div>
          ))}
        </div>
      ))}
    </Lightbox>
  );
}
