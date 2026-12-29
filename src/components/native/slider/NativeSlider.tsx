import type React from 'react';

export interface NativeSliderProps {
  value: number;
  min: number;
  max: number;
  width: number | '100%';
  colors: { thumb: string; active: string; inactive: string };
  testID: string;
  /** Snaps to multiples of this from `min`, such as whole pages; continuous when left out */
  step?: number;
  /** Runs from right to left: `min` at the right end */
  rtl?: boolean;
  disabled?: boolean;
  /** `line`: the redesign's player bar, a thin line with a small round thumb (Android; iOS's slider already is) */
  look?: 'material' | 'line';
  onValueChange: (value: number) => void;
  onSlidingStart?: () => void;
  onSlidingEnd: () => void;
}

// Platforms other than Android and iOS have no native slider
export const NativeSlider: React.FC<NativeSliderProps> = () => null;
