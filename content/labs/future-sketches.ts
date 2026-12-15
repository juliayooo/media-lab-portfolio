import type { Lab } from "@/lib/labs";
import tangibleMedia from "./tangible-media";
import { SHARED_NOTES } from "./shared-notes";
import { VISITORS as V } from "./visitors";

/** Future Sketches, from FUTURESKETCHESPROJS.md. Works are listed by slug (see content/projects.json). */
const futureSketches: Lab = {
  slug: "future-sketches",
  name: "Future Sketches",
  lead: "Drawing from my artistic practice to build creative educational experiences has been a thoroughly rewarding experience. I would be excited to develop creative design tools centered on diffusion noise as material. I want to formalize a process and strategy in studying this noise and extracting meaning from the statistical blur.",
  visitors: [V.theyllRememberGrab, V.galleryTeens, V.galleryVisitor, V.galleryHands, V.musicalKids, V.musicalPlayer, V.polaroid, V.rockAndLog, V.halmoniRoom, V.halmoniFloor],
  categories: [
    { title: "Art and Design", groups: [{ works: ["polaroid", "landline", "rock-and-log", "gameboy", "djm"] }] },
    { title: "Workshops", groups: [{ works: ["edu", "musical-interactive"] }] },
    { title: "Research", groups: [{ works: ["cassi", "diseuse", "afh-research"] }] },
  ],
  overrides: {
    diseuse: { summary: tangibleMedia.overrides!.diseuse.summary }, // same as Tangible Media
    edu: {
      title: "Breadboard Photo Galleries",
      tools: "Arduino · TinkerCAD · Components · Image2CPP",
      summary: "Developed a 3-day workshop teaching the foundations of current and an introduction to Arduino. Led 19 teens to creating breadboard photo galleries. Each iteratively built circuits, and converted images and pixel art into 1-bit cpp arrays to upload them to 1-inch OLED screens.",
    },
    cassi: {
      title: "CASSI (Companion for Anti-Social-Sexual Individuals)",
      summary: "A research experiment for Experimental Human Computer Interaction at the Creative Computing Institute at UAL. A Companion for Anti-Social-Sexual Individuals: a fine-tuned ResNet50 network watches through a built-in camera and judges faces, answering with its light-up face.",
    },
    // Same summary as the Tangible Media tab.
    "musical-interactive": { summary: tangibleMedia.overrides!["musical-interactive"].summary },
    djm: {
      summary: "Prompted by \"the ghost in the machine\" and the empathy we project onto technology, I built the saddest chatbot in the world: built in Python with NLTK in the spirit of Joseph Weizenbaum's Eliza, with no LLM, answering in edited responses from r/depression, r/comfort and r/askphilosophy.",
    },
  },
  // Page text already in this tab's summary or statement (same lines as on Tangible Media). Links stay; the photos take the freed width.
  hideText: {
    edu: tangibleMedia.hideText!.edu,
    "musical-interactive": tangibleMedia.hideText!["musical-interactive"],
    cassi: tangibleMedia.hideText!.cassi,
    "afh-research": tangibleMedia.hideText!["afh-research"],
    djm: ["Anne Anlin Cheng, in her review", "I was heavily inspired", "Python and Natural Language Toolkit", "Parsed and edited responses"],
  },
  notes: {
    "musical-interactive": [
      "Tasked with building an interactive installation for all ages to show the breadth of the curriculum in the Creative Technology Studio, I collaborated with two team members to create this child-friendly musical interactive installation. I used ESP32 controllers and low cost materials to create a \"deck\", mixing the pirate Gorillaz theme with the musical controls. Each sensor ran a different layer of the track, with the wheel's rotation controlling speed. Goal was building a tactile and interactive piece that demonstrated the studio's curriculum in Design, Coding, Physical Computing and Interactive Media.",
    ],
    polaroid: [
      "AI has totally taken over photo retouching and retouched images make up the fabric of online personas, which are quickly turning synonymous with our holistic personas. I wanted to implement a type of facetuning that was purely pixel editing and guess-timation. I created this piece because I was so interested in our human infatuation with creating and recreating images of ourselves. It was as popular of an engagement as I expected, and people of all ages enjoyed seeing photos of themselves printed physically and in real time, whether or not they realized their image had been altered.",
      "When we constantly generate and regenerate images of ourselves, I always wondered when that image loses its realness. This camera captures images, edits them, prints them out, then viewers photographed, edited and published those images. The thermal images fade over time. I see this life cycle as representative of our online identities, which I believe are real parts of us.",
    ],
    cassi: [
      "Before AI became extremely consumer-agentic and personalized, I was interested in the limits of AI, image classification, dating app algorithms and personal devices. I created a robot that could spot faces I would be attracted to in real time camera vision up to a 96% accuracy. I scraped both synthetic data from thispersondoesnotexist.com and online face datasets and sorted 4000+ images into HOT/NOT. Then I was able to fine-tune the ResNet50 image classification model, fabricate and accessorize a body, and pack it all inside on a Jetson Nano, a webcam, and an Arduino. This project is on GitHub and anyone can download the code, scrape and sort some faces, and train their own HOT/NOT model.",
    ],
    djm: [
      "I was inspired by Joseph Weizenbaum's Eliza, the first chatbot, and referenced his code structure to build the world's saddest chatbot. I scraped confessions from Reddit, where I felt the most honest and online thoughts would be. After filtering violent content, changing positioning to the first person and running sentiment analysis, the bot runs and detects the user's general sentiment, progressively becoming sadder throughout the conversation. Anyone with a Reddit developer account can update the responses or pull from new subreddits and run the page on their own.",
    ],
    // Statements not yet written for Future Sketches use the Tangible Media ones.
    landline: tangibleMedia.notes.landline,
    "rock-and-log": [
      ...SHARED_NOTES["rock-and-log"],
      tangibleMedia.notes["rock-and-log"][1], // from TM: diffusion noise as material, to pursue further
    ],
    diseuse: tangibleMedia.notes.diseuse, // same as Tangible Media
    "afh-research": SHARED_NOTES["afh-research"],
    gameboy: [
      "I was inspired by long distance and parasocial relationships, avatars, catfishes, female figures and violence in video games, and the idea of the infinite set.",
      "Infinite time and attention required.",
    ],
    edu: [
      "AI and screen fatigue was plaguing teen coders in the Creative Technology studio. I wanted to incorporate something physical that AI couldn't do for them and create an activity that equalized all skill levels.",
      "I developed this physical computing workshop that taught teens about the basics of current, microcontrollers, debounce, and the way that information is stored and processed by hardware. Drawing on play in my childhood with pixel art, and simple game devices, teens loaded them with their own pictures and pixel drawings. The total cost of the activity was $18/student and encouraged collaboration. This was the first introduction of physical computing into the studio.",
    ],
  },
};

export default futureSketches;
