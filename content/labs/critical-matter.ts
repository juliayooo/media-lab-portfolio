import type { Lab } from "@/lib/labs";
import tangibleMedia from "./tangible-media";
import { VISITORS as V } from "./visitors";

// Halmoni's intro, photo and model, shared with the Tangible Media tab.
const halmoni = tangibleMedia.categories[0].groups[0];

/** Critical Matter. Works are listed by slug (see content/projects.json). */
const criticalMatter: Lab = {
  slug: "critical-matter",
  name: "Critical Matter",
  visitors: [V.diseuseInside, V.diseuseCrowd, V.diseuseRoom, V.halmoniRoom, V.halmoniCrowd, V.halmoniFloor, V.halmoniRug, V.polaroid, V.rockAndLog],
  categories: [
    {
      title: "Selected Works",
      groups: [
        { works: ["cassi", "gameboy", "djm", "diseuse"] },
        { ...halmoni, works: ["polaroid", "landline", "rock-and-log", "clock-and-pond"] },
      ],
    },
  ],
  notes: {},
};

export default criticalMatter;
