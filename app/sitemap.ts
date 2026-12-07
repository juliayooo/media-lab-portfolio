import type { MetadataRoute } from "next";
import { href, projects } from "@/lib/content";

const SITE = "https://juliayoo.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE}/about` },
    { url: `${SITE}/cv` },
    ...projects.map((p) => ({ url: `${SITE}${href(p)}` })),
  ];
}
