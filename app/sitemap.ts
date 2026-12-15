import type { MetadataRoute } from "next";
import { labHref, labSlugs, LABS } from "@/lib/labs";

const SITE = "https://media-lab-portfolio.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...LABS.map((l) => ({ url: `${SITE}/${l.slug}`, priority: 1 })),
    { url: `${SITE}/about` },
    { url: `${SITE}/cv` },
    ...LABS.flatMap((l) => labSlugs(l).map((s) => ({ url: `${SITE}${labHref(l, s)}` }))),
  ];
}
