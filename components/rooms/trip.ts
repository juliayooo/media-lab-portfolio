/**
 * A move between two stops from an arrow or a click. The camera goes straight there, the same way every time, instead
 * of sweeping through any stops in between. The scene reads it each frame.
 */
export const trip: { current: { from: number; to: number; t: number } | null } = { current: null };
export const TRIP_SECONDS = 1.25;

/** How far a scroll is pushing toward the next stop (1) or the one before (-1), before it's enough to go there. */
export const pull = { target: 0, last: 0 };
