/** Photos of people with the work, shown in a strip at the top of the lab pages. Each lab picks from these. */
export type VisitorPhoto = { src: string; alt: string; w: number; h: number; credit?: string };

export const VISITORS = {
  halmoniRoom: { src: "/media/P1121241.JPG", alt: "Halmoni: one visitor talks on LANDLINE while another kneels at CLOCK AND POND", w: 2000, h: 1501 },
  halmoniRug: { src: "/media/halmoni-visitor.jpg", alt: "Halmoni: a visitor kneels on the rug beside POLAROID's printed strip", w: 1800, h: 2400 },
  halmoniCrowd: { src: "/media/halmoni-visitors-crowd.jpg", alt: "Halmoni: a crowd of visitors gathers in the room at the opening", w: 2400, h: 1800 },
  halmoniFloor: { src: "/media/halmoni-visitors-rug.jpg", alt: "Halmoni: two visitors talk on the rug while another listens on LANDLINE", w: 2400, h: 1800 },
  halmoniLandline: { src: "/media/halmoni-visitors-landline.jpg", alt: "Halmoni: two visitors sit together by LANDLINE", w: 1042, h: 782 },
  polaroid: { src: "/media/MTAVARES_1I8A0673.jpg", alt: "A visitor photographs POLAROID with her phone", w: 2000, h: 1334, credit: "Photo courtesy M. Tavares" },
  rockAndLog: { src: "/media/MTAVARES_1I8A0668.jpg", alt: "A visitor holds the ROCK remote and changes the channel on LOG TV", w: 2000, h: 1334, credit: "Photo by M. Tavares" },
  diseuseInside: { src: "/media/diseuse-visitors-1.jpg", alt: "DISEUSE: two visitors inside the projected installation", w: 2400, h: 2280 },
  diseuseCrowd: { src: "/media/diseuse-visitors-2.jpg", alt: "DISEUSE: an audience watches the four-channel projection", w: 2400, h: 1800 },
  diseuseRoom: { src: "/media/diseuse-visitors-3.jpg", alt: "DISEUSE: visitors stand and sit in the darkened gallery", w: 1800, h: 2400 },
  theyllRememberTiff: { src: "/media/theyll-remember-tiff.jpg", alt: "They'll definitely remember your efforts projected at TIFF Lightbox, with visitors on the floors below", w: 2400, h: 1800 },
  theyllRememberGrab: { src: "/media/theyll-remember-filmgrab.gif", alt: "Film grab from They'll definitely remember your efforts", w: 392, h: 220 },
  galleryTeens: { src: "/media/JBARRET_1H8A5486.jpg", alt: "Teens try the breadboard photo gallery", w: 1333, h: 2000, credit: "Photo courtesy J. Barrett" },
  galleryVisitor: { src: "/media/LOSMAN_1I8A0426.jpg", alt: "A visitor presses a button on the breadboard photo gallery", w: 1333, h: 2000, credit: "Photo courtesy L. Osman" },
  galleryHands: { src: "/media/LOSMAN_1I8A0466.jpg", alt: "Visitors press the buttons on the breadboard photo gallery", w: 2000, h: 1334, credit: "Photo courtesy L. Osman" },
  musicalKids: { src: "/media/TMMNGUYEN_055A5724.jpg", alt: "A child in headphones plays the Musical Interactive deck", w: 2000, h: 1334 },
  musicalPlayer: { src: "/media/IMG_2823.JPG", alt: "A visitor in headphones mixes on the Musical Interactive deck", w: 2000, h: 1333 },
} satisfies Record<string, VisitorPhoto>;
