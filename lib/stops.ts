import type { Category, RoomId } from "./rooms";

/** The categories, top row to bottom row of the floorplan, and their rooms left to right. */
export const CATEGORIES: { category: Category; rooms: RoomId[] }[] = [
  { category: "Professional", rooms: ["professional"] },
  { category: "Objects", rooms: ["sculptural", "bedroom"] },
  { category: "Video", rooms: ["video", "installations"] },
];

/**
 * Every place scrolling stops after the floorplan, in order. A category with several rooms
 * first shows all of them together, then each room on its own.
 */
export type Stop =
  | { kind: "category"; category: Category; rooms: RoomId[]; anchor: string }
  | { kind: "room"; id: RoomId; category: Category; anchor: string };

export const STOPS: Stop[] = CATEGORIES.flatMap(({ category, rooms }) => [
  ...(rooms.length > 1 ? [{ kind: "category" as const, category, rooms, anchor: category.toLowerCase() }] : []),
  ...rooms.map((id) => ({ kind: "room" as const, id, category, anchor: id === "video" ? "film" : id })),
]);

/** Scroll position (1 = first stop after the floorplan) of each room, and of each category's overview. */
export const ROOM_STOP = Object.fromEntries(STOPS.flatMap((s, i) => (s.kind === "room" ? [[s.id, i + 1]] : []))) as Record<RoomId, number>;
/** Where clicking a category lands: its overview, or its only room. */
export const CATEGORY_STOP = Object.fromEntries(
  CATEGORIES.map(({ category }) => [category, STOPS.findIndex((s) => s.category === category) + 1]),
) as Record<Category, number>;

/** The overview stop that also shows a room, if its category has one. */
export const OVERVIEW_OF = Object.fromEntries(
  STOPS.flatMap((s, i) => (s.kind === "category" ? s.rooms.map((r) => [r, i + 1]) : [])),
) as Partial<Record<RoomId, number>>;

/** Each room's name on the arrows, and when you point at it from outside. */
export const ROOM_NAMES: Record<RoomId, string> = {
  professional: "Professional", sculptural: "Halmoni", bedroom: "Bedroom", video: "Film", installations: "Installations",
};

/** Where each arrow leads from a stop (0 is the whole house), or null if there's nothing that way. */
export type Neighbours = { up: number | null; down: number | null; left: number | null; right: number | null };
export function neighbours(index: number): Neighbours {
  if (index === 0) return { up: null, down: CATEGORY_STOP[CATEGORIES[0].category], left: null, right: null };
  const stop = STOPS[index - 1];
  const floor = CATEGORIES.findIndex((c) => c.category === stop.category);
  const above = CATEGORIES[floor - 1], below = CATEGORIES[floor + 1];
  // Left to right along a floor: all its rooms together, then each room.
  const beside = (i: number) => (STOPS[i - 1]?.category === stop.category ? i : null);
  return {
    up: above ? CATEGORY_STOP[above.category] : 0,
    down: below ? CATEGORY_STOP[below.category] : null,
    left: beside(index - 1),
    right: beside(index + 1),
  };
}
