import { href, projects } from "./content";

export type RoomId = "professional" | "sculptural" | "bedroom" | "video" | "installations";
export type Category = "Professional" | "Objects" | "Video";
export type RoomWork = { slug: string; title: string; date: string; href: string; photo?: string };
export type Room = {
  id: RoomId;
  category: Category;
  label: string;
  title: string;
  lines: string[];
  caption?: string;
  photo: string;
  works: RoomWork[];
};

// Works listed here have no 3D object in their room, so opening one shows its photo instead.
const NO_MODEL = new Set<string>([]);

const works = (slugs: string[]): RoomWork[] =>
  slugs.flatMap((slug) => {
    const p = projects.find((x) => x.slug === slug);
    return p ? [{ slug, title: p.title, date: p.dateLabel, href: href(p), photo: NO_MODEL.has(slug) ? p.cover ?? undefined : undefined }] : [];
  });

// The order here is the order you walk through the rooms when scrolling. Each category is a row on the floorplan:
// Professional, then Objects (Halmoni, Bedroom), then Video (Film, Installations).
export const ROOMS: Room[] = [
  {
    id: "professional",
    category: "Professional",
    label: "Professional",
    title: "Professional Room",
    lines: [],
    photo: "/media/EBIENAIME_0K1A0142.jpg",
    works: works(["design", "web", "edu"]),
  },
  {
    id: "sculptural",
    category: "Objects",
    label: "Sculptural Installation",
    title: "Halmoni",
    lines: [],
    photo: "/media/julia-install.4.JPG",
    works: works(["polaroid", "landline", "rock-and-log", "clock-and-pond"]),
  },
  {
    id: "bedroom",
    category: "Objects",
    label: "Bedroom",
    title: "Bedroom",
    lines: [],
    photo: "/media/IMG_0771.jpg",
    works: works(["gameboy", "say-it-back", "djm", "cassi"]),
  },
  {
    id: "video",
    category: "Video",
    label: "Film",
    title: "Film",
    lines: [],
    photo: "/scene/tex/still-theyll.jpg",
    works: works(["theyll-definitely-remember"]),
  },
  {
    id: "installations",
    category: "Video",
    label: "Installations",
    title: "Installations",
    lines: [],
    photo: "/media/installwide.jpg",
    works: works(["video-installation", "mom-and-i"]),
  },
];

