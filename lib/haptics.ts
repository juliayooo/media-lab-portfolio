/**
 * Small taps you can feel on a phone. Android phones have a vibration setting for web pages. iPhones don't, but toggling
 * their built-in switch control gives a tap, as long as it happens in answer to a touch. Computers offer web pages no
 * way to do this (not even Mac trackpads), so there it does nothing.
 */
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const touchOnly = () => window.matchMedia("(pointer: coarse)").matches;
const vibrates = () => typeof navigator.vibrate === "function";

function switchTap() {
  const label = document.createElement("label");
  label.ariaHidden = "true";
  label.style.display = "none";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  label.appendChild(input);
  document.head.appendChild(label); // outside the page, so nothing on it sees the click
  label.click();
  label.remove();
}

/** A tap: `firm` for leaving a stop or opening a work, `soft` for arriving. */
export function tap(kind: "firm" | "soft" = "firm") {
  try {
    if (calm() || !touchOnly()) return;
    if (vibrates()) navigator.vibrate(kind === "firm" ? 14 : 7);
    else if (kind === "firm" && window.event?.type !== "touchmove") switchTap(); // mid-swipe, tapOnLift gives it instead
  } catch { /* never worth breaking anything for */ }
}

/** iPhones only allow a tap once the finger lifts, so a swipe's tap is given then. */
export function tapOnLift() {
  try { if (!calm() && touchOnly() && !vibrates()) switchTap(); } catch { /* as above */ }
}
