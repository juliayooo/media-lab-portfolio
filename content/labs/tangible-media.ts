import type { Lab } from "@/lib/labs";
import { VISITORS as V } from "./visitors";

/** Tangible Media, from TANGIBLEMEDIAPROJS.md. Works are listed by slug (see content/projects.json). */
const tangibleMedia: Lab = {
  slug: "tangible-media",
  name: "Tangible Media",
  lead: "Objects, rooms and machines that make data, memory and intelligence something you can hold, talk to and stand inside.",
  visitors: [V.theyllRememberGrab, V.halmoniRoom, V.halmoniCrowd, V.halmoniFloor, V.halmoniLandline, V.halmoniRug, V.polaroid, V.rockAndLog, V.diseuseInside, V.diseuseCrowd, V.theyllRememberTiff, V.musicalKids, V.galleryVisitor],
  categories: [
    {
      title: "Art & Design Work",
      groups: [
        {
          title: "Halmoni",
          intro: [
            "Halmoni (Harmony) is an installation composed of six electronic sculptures and animations. Each work is created using iterative fabrication processes alongside the customization of diffusion-based image models and language systems that transform historical and familial data.",
            "Working with these models beyond their intended functions, fragments of lineage, language, and history are translated, distorted, and reassembled, producing outputs that exist between recognition and imagination.",
            "The installation offers a glimpse into a world that is both collapsing and regenerating. Each sculpture holds an interaction with technology that is both intimate and foreign, a dichotomy essential to this world.",
          ],
          photos: [
            { src: "/media/halmoni-install-1.jpg", alt: "Halmoni installation: ROCK AND LOG, the rug and cushions, and POLAROID on its table" },
          ],
          still: { src: "/models/halmoni-room.png", alt: "3D model of the Halmoni room" },
          works: ["polaroid", "landline", "rock-and-log", "clock-and-pond"],
        },
        { works: ["say-it-back", "theyll-definitely-remember"] },
      ],
    },
    { title: "Research", groups: [{ works: ["diseuse", "cassi"] }] },
    { title: "Professional Work", groups: [{ works: ["edu", "musical-interactive"] }] },
  ],
  notes: {
    polaroid: [
      "When we constantly generate and regenerate images of ourselves, I always wondered when that image loses its realness. This camera captures images, edits them, prints them out, then viewers photographed and edited and published those images. The thermal images fade over time. I see this life cycle as representative of the online identity, which, I believe, are real parts of us.",
    ],
    landline: [
      "Halmoni awaits a speaker constantly, she sometimes mistakes rumble for a voice. The only information she has was all that I knew about her- personifying her made it clear how little I really knew. I wanted to experiment with voice agents to test the limits of human and computer connection. After installing the piece in two different settings, the rate of conversation skyrocketed when installed in a separate, private room. People's conversations went from Hellos to intimate conversations about life to malicious prompt injection. Some were touched by their conversations and some were disturbed and tried to interfere.",
    ],
    "rock-and-log": [
      "My grandparents have sat on the floor to watch Korean TV for over 50 years of living in Canada. They never learned English and they say that comparing Korea today to what it used to be is like \"comparing the sky to the land\". I wanted to commemorate the toys and landscape of their childhood, AI's interpretation, and the technology that keeps them connected to what was once their home.",
    ],
    "clock-and-pond": [
      "I wanted to incorporate a familiar material from the domestic space, and linear time into the space. The symbols and etchings were all shapes generated from my grandparents' words and memories.",
    ],
    "say-it-back": [
      "These machines were experiments and play on the bedroom technologies we interact with and our daily digital interactions.",
      "TOUCH ID is a phone that vibrates to the rhythm of one hour of my heart rate data collected from Apple Watch.",
      "HAPPY TO SEE ME is a finger that wags when it sees someone enter.",
      "ORIENTATION LOCK is a frame whose image always stays upright, like the orientation on a Facetime call or photo.",
      "I was thinking about how we commemorate and long for others in our interactions with technology. I wanted to play on our willingness to give up data by visualizing and creating tactile representations of this biometric data and the technology that becomes voyeur to our human relationships.",
    ],
    diseuse: [
      "This was the project created as part of my research project titled “The End of Exile: Exploring the Life and Work of Theresa Hak Kyung Cha and her Impact on Korean American Women today” supervised by Jennie Jieun Lee. Like my grandparents, Cha left Korea before the “Miracle on the Han River”, and she was killed in 1982. My research focused on using new technology to place Cha’s work in today’s context, with help from archival research at the Berkeley Art Museum and Pacific Film Archive (BAMPFA) and interviews with leading Korean American scholars including Grace M. Cho and Cathy Park Hong. This culminated in a 4-channel interactive video installation shown at the SMFA Mission Hill Gallery. The audience experiences a story about migration, identity development and cultural transformation through a 9-minute multi-media animated story. This project showed me how prominent the longing for a past we were not a part of was among Korean women and how technological experiences could help place us there.",
    ],
    cassi: ["I was thinking about loneliness and wondered how closely I could train a machine to learn my preferences."],
  },
};

export default tangibleMedia;
