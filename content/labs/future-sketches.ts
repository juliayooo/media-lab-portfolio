import type { Lab } from "@/lib/labs";
import { VISITORS as V } from "./visitors";

/** Future Sketches, from FUTURESKETCHESPROJS.md. Works are listed by slug (see content/projects.json). */
const futureSketches: Lab = {
  slug: "future-sketches",
  name: "Future Sketches",
  lead: "Drawing from my artistic practice to build creative educational experiences has been a thoroughly rewarding experience, and I would be excited to try to develop parts of my own artistic process into solidified, open source and usable tools for creativity and learning.",
  visitors: [V.galleryTeens, V.galleryVisitor, V.galleryHands, V.musicalKids, V.musicalPlayer, V.polaroid, V.rockAndLog, V.halmoniRoom, V.halmoniFloor],
  categories: [
    { title: "Workshops", groups: [{ works: ["edu", "musical-interactive"] }] },
    { title: "Open-Source Experiments", groups: [{ works: ["cassi", "djm", "gameboy"] }] },
    { title: "Installations", groups: [{ works: ["polaroid", "landline", "rock-and-log"] }] },
  ],
  overrides: {
    edu: {
      title: "Breadboard Photo Galleries",
      dateLabel: "AUGUST 2026",
      tools: "Arduino · TinkerCAD · Components · Image2CPP",
      summary: "Developed a 3-day workshop teaching the foundations of current and an introduction to Arduino. Led 19 teens to creating breadboard photo galleries. Each iteratively built circuits, and converted images and pixel art into 1-bit cpp arrays to upload them to 1-inch OLED screens.",
    },
    cassi: {
      title: "CASSI (Companion for Anti-Social-Sexual Individuals)",
      summary: "A research experiment for Experimental Human Computer Interaction at the Creative Computing Institute at UAL. A Companion for Anti Social-Sexual Individuals: a fine-tuned ResNet50 network watches through a built-in camera and judges faces, answering with its light-up face.",
    },
    djm: { summary: "An AI-less chatbot created for Big Data, the Self and Social Platforms." },
  },
  // The doc's Educational Design page ends after the breadboard workshop.
  hideRows: { edu: ["USER EXPERIENCE EVALUATION"] },
  notes: {
    "musical-interactive": [
      "Tasked with building an interactive installation for all ages to show the breadth of the curriculum in the Creative Technology Studio, I collaborated with 2 team members to create this child-friendly musical interactive installation. I used ESP32 controllers and low cost materials to create a \"deck\", mixing the pirate Gorillaz theme with the musical controls. Each sensor ran a different layer of the track, with the wheel's rotation controlling speed. Goal was building a tactile and interactive piece that demonstrated the studio's curriculum in Design, Coding, Physical Computing and Interactive Media.",
    ],
    polaroid: [
      "AI has totally taken over photo retouching and retouched images make up the fabric of online personas, which are quickly turning synonymous with our general personas. I wanted to implement a type of facetuning that was purely pixel editing and guess-timation. I created this piece because I was so interested in our human infatuation with creating and recreating images of ourselves. It was as popular of an engagement as I expected, and people of all ages enjoyed seeing photos of themselves printed physically and in real time, whether or not they truly realized their image had been altered.",
      "When we constantly generate and regenerate images of ourselves, I always wondered when that image loses its realness. This camera captures images, edits them, prints them out, then viewers photographed and edited and published those images. The thermal images fade over time. I see this life cycle as representative of the online identity, which, I believe, are real parts of us.",
    ],
    cassi: [
      "Before AI became extremely consumer-agentic and personalized, I was interested in the limits of AI, image classification, dating app algorithms and personal devices. I created a robot that could spot faces I would be attracted to in real time camera vision up to a 96% accuracy. I scraped both synthetic data from thispersondoesnotexist.com and online face datasets and sorted 4000+ images into HOT/NOT. Then I was able to fine-tune the RESNET50 image classification model, fabricate and accessorize a body, and pack it all inside on a Jetson Nano, a webcam, and an Arduino. This project is on GitHub and anyone can download the code, scrape and sort some faces, and train their own HOT/NOT model.",
    ],
    djm: [
      "I was inspired by Joseph Weizenbaum's Eliza, the first chatbot, and referenced his code structure to build the world's saddest chatbot. I scraped confessions from Reddit, where I felt the most honest and online thoughts would be. After filtering violent content, changing positioning to the first person and running sentiment analysis, the bot runs and detects the user's general sentiment, progressively becoming sadder throughout the conversation. Anyone with a Reddit developer account can update the responses or pull from new subreddits and run the page on their own.",
    ],
    edu: [
      "AI and screen fatigue was plaguing teen coders in the Creative Technology studio. I wanted to incorporate something physical that AI couldn't do for them and create an activity that equalized all skill levels.",
      "I developed this physical computing workshop that taught teens about the basics of current, microcontrollers, debounce, and the way that information is stored and processed by hardware. They were able to incorporate their personal interests in personalities in the images they chose. The total cost of the activity was $18/student and encouraged collaboration. This was the first introduction of physical computing into the studio.",
    ],
  },
};

export default futureSketches;
