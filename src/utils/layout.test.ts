import { describe, expect, it } from '@jest/globals';
import { heroParallax, pageIndex, revealProgress } from './layout';

describe('heroParallax', () => {
  const height = 400;

  it('is at rest at the top', () => {
    expect(heroParallax(0, height)).toEqual({ translateY: 0, scale: 1, opacity: 1 });
  });

  it('moves at half the scroll speed and fades as the page scrolls up', () => {
    const { translateY, scale, opacity } = heroParallax(120, height);
    expect(translateY).toBe(60);
    expect(scale).toBe(1);
    expect(opacity).toBeCloseTo(0.5);
  });

  it('stretches from the top when pulled down', () => {
    const { translateY, scale, opacity } = heroParallax(-100, height);
    expect(scale).toBeCloseTo(1.25);
    // Pinned to the top: half the extra height, which a centred scale adds above, pulled back up
    expect(translateY).toBe(-50);
    expect(opacity).toBe(1);
  });

  it('never fades below 0', () => {
    expect(heroParallax(10_000, height).opacity).toBe(0);
  });
});

describe('revealProgress', () => {
  it('is 0 until the section reaches the bottom of the screen', () => {
    expect(revealProgress(800, 900, 120)).toBe(0);
  });

  it('grows over the reveal distance', () => {
    expect(revealProgress(800, 740, 120)).toBeCloseTo(0.5);
  });

  it('stays at 1 once in view', () => {
    expect(revealProgress(800, 100, 120)).toBe(1);
  });
});

describe('pageIndex', () => {
  it('is the page more than half in view', () => {
    expect(pageIndex(0, 400, 5)).toBe(0);
    expect(pageIndex(590, 400, 5)).toBe(1);
    expect(pageIndex(610, 400, 5)).toBe(2);
  });

  it('stays on the first page while there are no pages yet', () => {
    expect(pageIndex(0, 400, 0)).toBe(0);
  });

  it('stays within the pages on an overscroll', () => {
    expect(pageIndex(-120, 400, 5)).toBe(0);
    expect(pageIndex(4000, 400, 5)).toBe(4);
  });
});
