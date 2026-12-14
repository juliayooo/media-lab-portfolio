import projectsJson from "@/content/projects.json";
import pagesJson from "@/content/pages.json";
import mediaJson from "@/content/media.json";
import cvJson from "@/content/cv.json";

export type Section = "art" | "professional";
export type Group = "installation" | "earlier" | "education" | "web" | "design" | "research";

export type Project = {
  slug: string;
  title: string;
  dateLabel: string;
  section: Section;
  group: Group;
  cover: string | null;
  covers: string[];
  summary: string;
  materials?: string;
  tools?: string;
  year?: number;
  body: string;
};

export type CvSection = {
  heading: string;
  entries: { year?: string; text: string; detail?: string; bullets?: string[]; skills?: string; links: { url: string; label: string }[] }[];
};

export const projects = projectsJson as Project[];
export const pages = pagesJson as Record<"information" | "cv", string>;
export const media = mediaJson as Record<string, { w: number; h: number }>;
export const cv = cvJson as CvSection[];

export const GROUP_LABEL: Record<Group, string> = {
  installation: "Installations",
  earlier: "Moving image & earlier work",
  education: "Education",
  web: "Web / Info design",
  design: "Copy / Logo design",
  research: "Research",
};

export const href = (p: Pick<Project, "section" | "slug">) => `/${p.section}/${p.slug}`;
export const bySection = (s: Section) => projects.filter((p) => p.section === s);
export const byGroup = (g: Group) => projects.filter((p) => p.group === g);
export const getProject = (section: Section, slug: string) =>
  projects.find((p) => p.section === section && p.slug === slug);

export const SITE = {
  name: "Julia Yoo",
  tagline: "Multidisciplinary artist working across installation, interactivity and data. Toronto → Boston.",
  socials: [
    { label: "Instagram", url: "https://www.instagram.com/juliayooart/" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/julia-yoo-92a7282b5/" },
    { label: "GitHub", url: "https://github.com/juliayooo" },
  ],
  resume: "/media/Julia-Yoo-Resume-2026.pdf",
};

/** Bio paragraphs from the Cargo "Information" page (the span=6 column). */
export function aboutBio(): string[] {
  const col = pages.information.split(/<!-- column span=6 -->/)[1]?.split(/<!-- column/)[0] ?? "";
  return col
    .split(/\n\s*\n|  \n\s*  \n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}
