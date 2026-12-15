import type { Lab } from "@/lib/labs";
import tangibleMedia from "./tangible-media";
import { SHARED_NOTES } from "./shared-notes";
import futureSketches from "./future-sketches";
import { VISITORS as V } from "./visitors";

// Halmoni's intro, photo and model, shared with the Tangible Media tab.
const halmoni = tangibleMedia.categories[0].groups[0];

/** Critical Matter. Works are listed by slug (see content/projects.json). */
const criticalMatter: Lab = {
  slug: "critical-matter",
  name: "Critical Matter",
  lead: "Objects and experiences that force the user to consider the biases and vulnerabilities they project onto technology.",
  visitors: [V.diseuseInside, V.diseuseRoom, V.halmoniRoom, V.halmoniCrowd, V.halmoniFloor, V.halmoniRug, V.polaroid, V.rockAndLog],
  categories: [
    {
      title: "Critical Art and Design",
      groups: [
        { ...halmoni, works: ["polaroid", "landline", "rock-and-log", "clock-and-pond"] },
        { works: ["gameboy", "djm"] },
      ],
    },
    { title: "Research", groups: [{ works: ["afh-research", "cassi", "diseuse"] }] },
  ],
  // Page text already in this tab's statement (same lines as on Tangible Media). The report link stays; the photos take the freed width.
  // don't judge me's summary is the Future Sketches one, which covers its page text.
  overrides: {
    djm: { summary: futureSketches.overrides!.djm.summary },
    diseuse: { summary: tangibleMedia.overrides!.diseuse.summary }, // same as Tangible Media and Future Sketches
  },
  hideText: {
    "afh-research": tangibleMedia.hideText!["afh-research"],
    cassi: tangibleMedia.hideText!.cassi,
    djm: futureSketches.hideText!.djm,
  },
  // Statements not yet written for Critical Matter use the Tangible Media ones.
  // Statements from the other tabs, with the paragraphs that speak to this lab added (2026-12-14).
  notes: {
    cassi: [
      SHARED_NOTES.cassi[0],
      futureSketches.notes.cassi[0], // dating-app algorithms, scraping and sorting faces into HOT/NOT
      SHARED_NOTES.cassi[1], // Ornamentalism
      tangibleMedia.notes.cassi[1], // AI learning our behaviours beyond social media algorithms
    ],
    diseuse: tangibleMedia.notes.diseuse, // same as Tangible Media and Future Sketches
    polaroid: [
      futureSketches.notes.polaroid[0], // retouching, online personas, edits people didn't notice
      ...tangibleMedia.notes.polaroid,
    ],
    landline: tangibleMedia.notes.landline,
    "rock-and-log": [
      ...SHARED_NOTES["rock-and-log"],
      tangibleMedia.notes["rock-and-log"][1], // diffusion noise as material
    ],
    "clock-and-pond": [
      ...SHARED_NOTES["clock-and-pond"],
      tangibleMedia.notes["clock-and-pond"][1], // everyday materials and altered functions reveal behaviour
    ],
    "afh-research": [
      ...SHARED_NOTES["afh-research"],
      tangibleMedia.notes["afh-research"][3], // data made sustainable, readable and accessible
    ],
    // Written for Future Sketches.
    gameboy: futureSketches.notes.gameboy,
    djm: futureSketches.notes.djm,
  },
};

export default criticalMatter;
