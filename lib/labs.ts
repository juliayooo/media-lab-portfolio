import { projects, type Project } from "./content";
import type { VisitorPhoto } from "@/content/labs/visitors";
import futureSketches from "@/content/labs/future-sketches";
import tangibleMedia from "@/content/labs/tangible-media";
import criticalMatter from "@/content/labs/critical-matter";

/** One lab's tab: its categories, each made of groups of works, and the lab-specific note on each work. */
export type Lab = {
  slug: string;
  name: string;
  /** The tab's opening text. Paragraphs are separated by a blank line. */
  lead?: string;
  /** Small label above the lead, e.g. "Statement". */
  leadLabel?: string;
  /** Photos of people with the work, shown before the projects. */
  visitors?: VisitorPhoto[];
  categories: { title: string; groups: { title?: string; intro?: string[]; photos?: { src: string; alt: string }[]; still?: { src: string; alt: string }; works: string[] }[] }[];
  /** Paragraphs written for this lab, shown under the work's summary. */
  notes: Record<string, string[]>;
  /** Replacement title, date, tools or summary, only where this lab's differs from projects.json. */
  overrides?: Record<string, Partial<Pick<Project, "title" | "dateLabel" | "tools" | "summary">>>;
  /** Page rows to leave out on this lab's version of a work: any row containing one of these strings. */
  hideRows?: Record<string, string[]>;
  /** Page text to leave out on this lab's version of a work: any line containing one of these strings.
   *  A column left empty is dropped. */
  hideText?: Record<string, string[]>;
};

/** The tabs, in header order. Add a lab by adding its file here. */
export const LABS: Lab[] = [tangibleMedia, futureSketches, criticalMatter];

export const getLab = (slug: string) => LABS.find((l) => l.slug === slug);

const find = (slug: string) => {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project "${slug}" in a lab file`);
  return p;
};

/** Drops body lines containing any of `hide`, then any column left with nothing in it.
 *  A dropped column's width goes to the last picture column in its row, so the pictures grow into the space. */
const withoutText = (body: string, hide: string[]) =>
  body.split("<!-- row -->").map((row) => {
    const parts = row.split(/(<!-- column[^>]*-->)/);
    const keep = (t: string) => t.split("\n").filter((l) => !hide.some((h) => l.includes(h))).join("\n");
    const cols: { marker: string; text: string }[] = [];
    let freed = 0;
    for (let i = 1; i < parts.length; i += 2) {
      const text = keep(parts[i + 1] ?? "");
      if (text.replace(/[\s\\]/g, "")) cols.push({ marker: parts[i], text });
      else freed += Number(parts[i].match(/span=(\d+)/)?.[1] ?? 0);
    }
    const pic = cols.findLastIndex((c) => c.text.includes("!["));
    const span = (m: string) => Number(m.match(/span=(\d+)/)?.[1]);
    if (freed && pic >= 0 && span(cols[pic].marker)) cols[pic].marker = `<!-- column span=${Math.min(12, span(cols[pic].marker) + freed)} -->`;
    return keep(parts[0]) + cols.map((c) => c.marker + c.text).join("");
  }).join("<!-- row -->");

/** A project as this lab shows it. */
export const labProject = (lab: Lab, slug: string): Project => {
  const p = find(slug);
  const hide = lab.hideRows?.[slug];
  let body = hide ? p.body.split("<!-- row -->").filter((row) => !hide.some((h) => row.includes(h))).join("<!-- row -->") : p.body;
  const text = lab.hideText?.[slug];
  if (text) body = withoutText(body, text);
  return { ...p, ...lab.overrides?.[slug], body };
};

export const labSlugs = (lab: Lab) => lab.categories.flatMap((c) => c.groups.flatMap((g) => g.works));
export const labHref = (lab: Lab, slug: string) => `/${lab.slug}/${slug}`;
