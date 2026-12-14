import type { Lab } from "@/lib/labs";
import tangibleMedia from "./tangible-media";
import futureSketches from "./future-sketches";
import { VISITORS as V } from "./visitors";

// Halmoni's intro, photo and model, shared with the Tangible Media tab.
const halmoni = tangibleMedia.categories[0].groups[0];

/** Critical Matter. Works are listed by slug (see content/projects.json). */
const criticalMatter: Lab = {
  slug: "critical-matter",
  name: "Critical Matter",
  lead: "Objects and experience that force the user to consider the biases and vulnerabilities they project on technology.",
  visitors: [V.diseuseInside, V.diseuseCrowd, V.diseuseRoom, V.halmoniRoom, V.halmoniCrowd, V.halmoniFloor, V.halmoniRug, V.polaroid, V.rockAndLog],
  categories: [
    { title: "Research", groups: [{ works: ["afh-research", "cassi", "diseuse"] }] },
    {
      title: "Critical Art and Design",
      groups: [
        { works: ["gameboy", "djm"] },
        { ...halmoni, works: ["polaroid", "landline", "rock-and-log", "clock-and-pond"] },
      ],
    },
  ],
  // Page text already in this tab's statement (same lines as on Tangible Media). The report link stays; the photos take the freed width.
  // don't judge me's summary is the Future Sketches one, which covers its page text.
  overrides: { djm: { summary: futureSketches.overrides!.djm.summary } },
  hideText: {
    "afh-research": tangibleMedia.hideText!["afh-research"],
    cassi: tangibleMedia.hideText!.cassi,
    djm: futureSketches.hideText!.djm,
  },
  // Statements not yet written for Critical Matter use the Tangible Media ones.
  notes: {
    cassi: tangibleMedia.notes.cassi,
    diseuse: tangibleMedia.notes.diseuse,
    polaroid: tangibleMedia.notes.polaroid,
    landline: tangibleMedia.notes.landline,
    "rock-and-log": tangibleMedia.notes["rock-and-log"],
    "clock-and-pond": tangibleMedia.notes["clock-and-pond"],
    "afh-research": tangibleMedia.notes["afh-research"],
    // Written for Future Sketches.
    gameboy: futureSketches.notes.gameboy,
    djm: futureSketches.notes.djm,
  },
};

export default criticalMatter;
