/**
 * The corner radius for a view inset by `padding` inside one rounded by `outer`, so both corners curve around the same
 * centre. Copying the container's radius makes the inner corner look too round. Never below 2, so a large inset
 * doesn't square the corner off.
 */
export const innerRadius = (outer: number, padding: number) => Math.max(outer - padding, 2);

const clamp01 = (value: number) => {
  'worklet';
  return Math.min(1, Math.max(0, value));
};

/**
 * A full-bleed hero's motion for the page's scroll offset: it trails the page at half speed and its text fades as it
 * scrolls away, and a pull past the top stretches it from its top edge. `height` is the hero's.
 */
export const heroParallax = (offset: number, height: number) => {
  'worklet';
  if (offset < 0) {
    const scale = 1 - offset / height;
    // The page moves down by the pull; a centred scale grows half of it above, and half the pull moves it the rest
    return { translateY: offset / 2, scale, opacity: 1 };
  }
  return { translateY: offset / 2, scale: 1, opacity: clamp01(1 - offset / (height * 0.6)) };
};

/** How far a section has come in from the screen's foot (0 to 1), over `distance` points: the scroll-in reveal */
export const revealProgress = (viewportBottom: number, sectionTop: number, distance: number) => {
  'worklet';
  return clamp01((viewportBottom - sectionTop) / distance);
};

/** The page of a paged row more than half in view, kept within its `count` pages (the first while there are none) */
export const pageIndex = (offset: number, pageWidth: number, count: number) => {
  'worklet';
  if (count <= 0 || pageWidth <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(offset / pageWidth)));
};
