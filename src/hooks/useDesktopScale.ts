import { useEffect } from "react";

/** The game is laid out on a phone-sized canvas on desktop, then scaled to fit the window. */
export const DESIGN_WIDTH = 412;
export const DESIGN_HEIGHT = 732; // 9:16
/** How much of the window height the game card fills on desktop. */
const HEIGHT_SHARE = 0.7;
const DESKTOP_MIN_WIDTH = 701;
const WINDOW_MARGIN = 64;

/** Works out the desktop zoom for a window size: the card fills 70% of the height and fits the width. */
export function getDesktopScale(width: number, height: number) {
  if (width < DESKTOP_MIN_WIDTH) return 1;
  const byHeight = ((height - WINDOW_MARGIN) * HEIGHT_SHARE) / DESIGN_HEIGHT;
  const byWidth = (width - WINDOW_MARGIN) / DESIGN_WIDTH;
  // Below 0.75 the text gets too small to read, so very short windows scroll a little instead.
  return Math.max(0.75, Math.min(byHeight, byWidth));
}

/**
 * Sets --app-zoom on <html>, which the desktop styles use to zoom the game card (and pop-ups,
 * which render outside it). CSS zoom re-lays out the page at the new size, so text stays sharp.
 */
export default function useDesktopScale() {
  useEffect(() => {
    const root = document.documentElement;
    const update = () =>
      root.style.setProperty(
        "--app-zoom",
        getDesktopScale(window.innerWidth, window.innerHeight).toFixed(3),
      );
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
}
