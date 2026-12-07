import { projects, type Project } from "./content";
import tangibleMedia from "@/content/labs/tangible-media";

/** One lab's tab: its categories, each made of groups of works, and the lab-specific note on each work. */
export type Lab = {
  slug: string;
  name: string;
  lead?: string;
  categories: { title: string; groups: { title?: string; intro?: string[]; photos?: { src: string; alt: string }[]; works: string[] }[] }[];
  /** Paragraphs written for this lab, shown under the work's summary. */
  notes: Record<string, string[]>;
  /** Replacement summaries, only where this lab's differs from projects.json. */
  summaries?: Record<string, string>;
};

/** The tabs, in header order. Add a lab by adding its file here. */
export const LABS: Lab[] = [tangibleMedia];

export const getLab = (slug: string) => LABS.find((l) => l.slug === slug);

const find = (slug: string) => {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project "${slug}" in a lab file`);
  return p;
};

/** A project as this lab shows it. */
export const labProject = (lab: Lab, slug: string): Project => {
  const p = find(slug);
  return lab.summaries?.[slug] ? { ...p, summary: lab.summaries[slug] } : p;
};

export const labSlugs = (lab: Lab) => lab.categories.flatMap((c) => c.groups.flatMap((g) => g.works));
export const labHref = (lab: Lab, slug: string) => `/${lab.slug}/${slug}`;
