import { describe, expect, it } from '@jest/globals';
import { liftedSubtitles } from './subtitleStyle';

describe('liftedSubtitles', () => {
  it('lifts the cue above the controls while they show', () => {
    expect(liftedSubtitles({ fontScale: 1.2 }, true)).toEqual({ fontScale: 1.2, bottomPadding: 0.2 });
  });

  it('leaves the style as it is while the controls are hidden', () => {
    const style = { bottomPadding: 0.02 };
    expect(liftedSubtitles(style, false)).toBe(style);
  });

  it('keeps a padding that already clears the controls', () => {
    expect(liftedSubtitles({ bottomPadding: 0.3 }, true)).toEqual({ bottomPadding: 0.3 });
  });
});
