import { ROOM_NAMES, STOPS, neighbours } from "@/lib/stops";

const PATHS = { up: "M4 15l8-8 8 8", down: "M4 9l8 8 8-8", left: "M15 4l-8 8 8 8", right: "M9 4l8 8-8 8" };
const FLOOR_SIDES = ["up", "down"] as const;
const ROOM_SIDES = ["left", "right"] as const;

/** The name of a stop, as the arrows show it. */
function stopName(index: number) {
  if (index === 0) return "Whole house";
  const stop = STOPS[index - 1];
  return stop.kind === "category" ? `All ${stop.category.toLowerCase()}` : ROOM_NAMES[stop.id];
}

/**
 * Quiet arrows at the edges of the stage: left and right in a room, up and down when a whole floor is in view.
 * Professional is a floor of one room, so it counts as a floor.
 */
export default function RoomArrows({ index, goTo }: { index: number; goTo: (index: number) => void }) {
  const to = neighbours(index);
  const stop = STOPS[index - 1];
  const wholeFloor = stop.kind === "category" || stop.id === "professional";
  return (
    <nav className="room-arrows" aria-label="Rooms and floors">
      {(wholeFloor ? FLOOR_SIDES : ROOM_SIDES).map((side) => {
        const target = to[side];
        const name = target === null ? null : stopName(target);
        return (
          <button
            key={side} className={`room-arrow ${side}`} disabled={target === null}
            aria-label={name ? `Go ${side} to ${name}` : `Nothing ${side} from here`}
            onClick={() => { if (target !== null) goTo(target); }}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d={PATHS[side]} /></svg>
            {name && <span className="mono">{name}</span>}
          </button>
        );
      })}
    </nav>
  );
}
