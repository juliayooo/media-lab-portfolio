import type { Lab } from "@/lib/labs";
import { VISITORS as V } from "./visitors";

/** Tangible Media, from TANGIBLEMEDIAPROJS.md. Works are listed by slug (see content/projects.json). */
const tangibleMedia: Lab = {
  slug: "tangible-media",
  name: "Tangible Media",
  lead: "Objects, rooms and machines that merge information and memory into experiences, making sense of what is quietly lost.",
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
        { works: ["theyll-definitely-remember", "say-it-back"] },
      ],
    },
    { title: "Research", groups: [{ works: ["diseuse", "cassi", "afh-research"] }] },
    { title: "Educational Design", groups: [{ works: ["edu", "musical-interactive"] }] },
  ],
  overrides: {
    diseuse: {
      summary: "This was the project created as part of my research project titled “The End of Exile: Exploring the Life and Work of Theresa Hak Kyung Cha and her Impact on Korean American Women today” supervised by Jennie Jieun Lee. Like my grandparents, Cha left Korea before the “Miracle on the Han River”, and she was killed in 1982. My research focused on using new technology to place Cha’s work in today’s context, with help from archival research at the Berkeley Art Museum and Pacific Film Archive (BAMPFA) and interviews with leading Korean American scholars including Grace M. Cho and Cathy Park Hong. This culminated in a 4-channel interactive video installation shown at the SMFA Mission Hill Gallery.",
    },
    cassi: {
      summary: "A Companion for Anti-Social-Sexual Individuals: a fine-tuned ResNet50 network watches through a built-in camera and judges faces, answering with its light-up face. The model is trained on 4,000+ synthetic and celebrity faces, sorted into the painfully strict categories of “yes” and “no”: the question of attractiveness. It identifies faces I would deem attractive with 96% accuracy. Its built-in camera uses OpenCV to detect faces in live video and send them to the model for judgement, then serial data tells a microcontroller to light the robot's face indicating yes or no.",
    },
    "musical-interactive": {
      summary: "Built a Gorillaz-themed live musical interactive from scratch with two collaborators on a near-zero budget.\n\nFabricated a DJ deck fitted with ESP32-powered interactions, each of which triggered one layer of “On Melancholy Hill” by Gorillaz. Switches controlled beats, a button controlled vocals, a compass controlled synth, and distance controlled the bassline. A pirate wheel controlled speed.",
    },
  },
  // Page text already in this tab's summary or statement. The GitHub and report links stay; the photos take the freed width.
  hideText: {
    "musical-interactive": ["MUSICAL", "INTERACTIVE", "Built a Gorillaz", "Fabricated a DJ deck", "Switches controlled", "A big hit", "HTML, JavaScript", "Rhino3D, PLA, Components"],
    "say-it-back": ["NOVEMBER 2025", "say it back  ", "A collection of 3", "ORIENTATION LOCK", "A warp stabilizer", "TOUCH ID", "A 12 hour day", "HAPPY TO SEE ME", "A wagging appendage", "Plywood, Hardware", "Laser Etched", "Adobe Illustrator, C++", "Acrylic, Hardware", "12 hour loop", "Cardboard, Scar Tape", "Rhino3D, OpenCV"],
    edu: ["JULY 2026", "PHYSICAL COMPUTING", "Developed a 3-day workshop", "Led 19 teens", "Arduino, Electronics, TinkerCAD"],
    cassi: ["APRIL 2025", "Companion for Anti Social Sexual Individuals", "(CASSI)", "CASSI is a Companion", "CASSI runs on a neural network", "The model is able to identify", "3D printed PVA", "Data from thispersondoesnotexist", "Python & TensorFlow"],
    "afh-research": ["ARTISTS FOR HUMANITY", "RESEARCH AND EVALUATION", "A post-secondary alumni", "I remodelled", "The report calculates", "Python, Pandas", "Salesforce, Looker", "LaTeX"],
  },
  notes: {
    polaroid: [
      "When we constantly generate and regenerate images of ourselves, I always wondered when that image loses its realness. This camera captures images, edits them, prints them out, then viewers photographed, edited and published those images. The thermal images fade over time. I see this life cycle as representative of our online identities, which I believe are real parts of us.",
    ],
    landline: [
      "Halmoni waits constantly for a speaker; she sometimes mistakes a rumble for a voice. The only information she has was all that I knew about her- personifying her made it clear how little I really knew. I wanted to experiment with voice agents to test the limits of human and computer connection, and our treatment of the uncanny. The rate of conversation skyrocketed when installed in a separate, private room. People's conversations went from short greetings, to intimate conversations about life, to malicious prompt injection. Some were touched by their conversations and some were disturbed and tried to interfere. I would prefer to move away from such literal simulations, but the experiment taught me about the breadth of behaviours exhibited towards a persona like this.",
    ],
    "rock-and-log": [
      "My grandparents have sat on the floor to watch Korean TV for over 50 years of living in Canada. They never learned English and they say that comparing Korea today to what it used to be is like \"comparing the sky to the land\". I wanted to commemorate the toys and landscape of their childhood, AI's interpretation, and the technology that keeps them connected to what was once their home. I displayed looping multi-media animations on each channel, letting the user decide which world to indulge in.",
      "This process of using diffusion noise as material in multi-media art and design is something I would like to pursue further. I want to formalize a process and strategy in studying this noise and extracting meaning from the statistical blur.",
    ],
    "clock-and-pond": [
      "I wanted to incorporate a familiar material from the domestic space, and linear time into the space. The symbols and etchings were all shapes generated from my grandparents' words and memories. I wanted to activate these static and familiar objects into dynamic and living objects with more playful functions, while adding the cybernetic-historic-natural aesthetic of the installation.",
      "Simple objects made with more recognizable materials is something I would like to incorporate more in my research and work. Drawing from the material of something so everyday is powerful in revealing and understanding user behaviour once the functions are altered or enhanced.",
    ],
    "say-it-back": [
      "These machines were experiments and play on the bedroom technologies we interact with and our daily digital interactions.",
      "TOUCH ID is a phone that vibrates to the rhythm of one hour of my heart rate data collected from Apple Watch. (The vibration is subtle and difficult to document, but it vibrates in your hand as a notification would.)\nHAPPY TO SEE ME is a finger that wags when it sees someone enter.\nORIENTATION LOCK is a frame whose image always stays upright, like the orientation on a FaceTime call or photo.",
      "I was thinking about how we commemorate and long for others in our interactions with technology. I wanted to play on our willingness to give up data by visualizing and creating tactile representations of this biometric data and the technology that becomes voyeur to our human relationships.",
      "TeleAbsence: At the lab, I would love to expand this type of biometric data manipulation with customizable objects for other users. I have thought about using biometric data to recreate the likenesses and life of people no longer with us, or far away.",
    ],
    diseuse: [
      "The audience experiences a story about migration, identity development and cultural transformation through a 9-minute multi-media animated story. This project showed me how prominent the longing for a past we were not a part of was among Korean women and how technological experiences could help place us there.",
      "I would be excited to continue this work in interactive video installation, and the methods used including diffusion and noise-led visual direction. Drawing from academics and authors is a big part of my work, and this work in archive and qualitative research remains instrumental to my work.",
    ],
    cassi: [
      "I was thinking about loneliness and wondered how closely I could train a machine to learn my preferences. Love and sex have become hopelessly intertwined with our online identities over the last few decades, and love no longer has any separation from the performance, enhancement and sensationalism of internet media. Our associations with a human image on a screen, especially a woman's, have become inherently sexual. We've become used to sorting images of women so casually. I wanted to point out this absurdity by making these interactions physical and public, making any passerby subject to this judgement.",
      "AI and neural networks have innovative abilities to learn. Training AI to learn our behaviours beyond the traditional ones found in social media algorithms is something I would continue to incorporate in my research and work.",
    ],
    "theyll-definitely-remember": [
      "This film is a multi-media animation fabricated in part with pieces from noisy diffusion images. The story is built around conversation I had with my grandparents about their lives, and is sandwiched between expressions of my experience of identity formation in the digital age amongst this lost history. I combined quotes and personal testimonial with images related to their memories, trying to illustrate the mishmash of information and tangible personal experience. I hoped to imagine the world of loss and play that my grandparents grew up in, against my experience coming of age in the context of my digital-cultural experience.",
      "This is another example of the manipulation of diffusion and noise-based images into activated, live materials and experiences. The material is so deeply encoded that it holds an inherent, transportative ability that is impossible to describe or replicate in other materials, due to its uniquely digital origin.",
    ],
    edu: [
      "My mission with my educational programming was to reinfuse technology with play and personality, by bringing it back into the physical world. I wanted to teach foundations of electricity and current, and the interactive uses of sensors and microcontrollers by programming tactile objects. Drawing on play in my childhood with pixel art, and simple game devices, teens learned about data, cpp arrays, current and physical computing foundations by building these breadboard photo galleries and loading them with their own pictures and pixel drawings.",
      "In Tangible Media, my goal is to create meaningful objects and experiences that can be transferred to artistic and educational settings.",
    ],
    "afh-research": [
      "A post-secondary alumni data overhaul for Artists for Humanity. I submitted the 2025 National Student Clearinghouse (NSC) request and combined its return with 5+ years of historical NSC returns, internal education records and existing Salesforce data into one deduplicated master dataset.",
      "I remodelled the data as Contacts with College Affiliation records, loaded 2,000+ alumni–college enrollments and graduations and 60 new colleges into Salesforce, and wrote the 2025 enrollment and graduation report for the Education and Development teams.",
      "The report calculates a six-year college graduation rate following the Boston Public Schools / Boston Foundation methodology: 32.0% for all 2018 high school graduates and 37.9% for former participants with 108+ program hours.",
      "The ultimate mission of this project was making data more sustainable, readable and accessible.",
    ],
    "musical-interactive": [
      "For a live installation at AFH's biggest annual show, my two collaborators and I developed this DJ deck inspired by \"On Melancholy Hill\" by Gorillaz. This installation was targeted at teens and children, encouraging play with sensors, switches, music and visual feedback.",
      "My role was the concept design, and the fabrication of the physical objects, including 3D modelling, printing and construction. I also connected the objects to the JavaScript program and created the setup flow.",
    ],
  },
};

export default tangibleMedia;
