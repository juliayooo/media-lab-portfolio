import { projects, type Project } from "./content";
import type { VisitorPhoto } from "@/content/labs/visitors";
import futureSketches from "@/content/labs/future-sketches";
import tangibleMedia from "@/content/labs/tangible-media";
import criticalMatter from "@/content/labs/critical-matter";

/** One lab's tab: its categories, each made of groups of works, and the lab-specific note on each work. */
export type Lab = {
  slug: string;
  name: string;
  lead?: string;
  /** Photos of people with the work, shown before the projects. */
  visitors?: VisitorPhoto[];
  categories: { title: string; groups: { title?: string; intro?: string[]; photos?: { src: string; alt: string }[]; still?: { src: string; alt: string }; works: string[] }[] }[];
  /** Paragraphs written for this lab, shown under the work's summary. */
  notes: Record<string, string[]>;
  /** Replacement title, date, tools or summary, only where this lab's differs from projects.json. */
  overrides?: Record<string, Partial<Pick<Project, "title" | "dateLabel" | "tools" | "summary">>>;
  /** Page rows to leave out on this lab's version of a work: any row containing one of these strings. */
  hideRows?: Record<string, string[]>;
};

/** The tabs, in header order. Add a lab by adding its file here. */
export const LABS: Lab[] = [tangibleMedia, futureSketches, criticalMatter];

export const getLab = (slug: string) => LABS.find((l) => l.slug === slug);

const find = (slug: string) => {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project "${slug}" in a lab file`);
  return p;
};

/** A project as this lab shows it. */
export const labProject = (lab: Lab, slug: string): Project => {
  const p = find(slug);
  const hide = lab.hideRows?.[slug];
  const body = hide ? p.body.split("<!-- row -->").filter((row) => !hide.some((h) => row.includes(h))).join("<!-- row -->") : p.body;
  return { ...p, ...lab.overrides?.[slug], body };
};

export const labSlugs = (lab: Lab) => lab.categories.flatMap((c) => c.groups.flatMap((g) => g.works));
export const labHref = (lab: Lab, slug: string) => `/${lab.slug}/${slug}`;
