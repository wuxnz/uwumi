import React, { useRef } from 'react';
import { Box, Host, Row, Slider as ComposeSlider } from '@expo/ui/jetpack-compose';
import {
  background,
  clip,
  fillMaxHeight,
  fillMaxWidth,
  height,
  Shapes,
  size,
  testID as testTag,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import type { NativeSliderProps } from './NativeSlider';
import { useMaterialHost } from '@/components/native/materialHost';

// The redesign's player bar: a thin rounded line and a small round thumb, in place of Material's thick track
const LINE_HEIGHT = 4;
const LINE_THUMB = 14;

export const NativeSlider = ({
  value,
  min,
  max,
  width,
  colors,
  testID,
  step,
  rtl,
  disabled,
  look = 'material',
  onValueChange,
  onSlidingStart,
  onSlidingEnd,
}: NativeSliderProps) => {
  const isSliding = useRef(false);
  const materialHost = useMaterialHost();
  // Compose counts the stops between the ends
  const steps = step ? Math.max(0, Math.round((max - min) / step) - 1) : 0;
  // Compose's weights must be above 0, so an empty or full bar keeps a sliver of the other side
  const played = Math.min(0.9999, Math.max(0.0001, max > min ? (value - min) / (max - min) : 0));

  return (
    <Host
      {...materialHost}
      matchContents={{ vertical: true }}
      layoutDirection={rtl ? 'rightToLeft' : undefined}
      style={{ width }}>
      <ComposeSlider
        value={value}
        min={min}
        max={max}
        steps={steps}
        enabled={!disabled}
        colors={{
          thumbColor: colors.thumb,
          activeTrackColor: colors.active,
          inactiveTrackColor: colors.inactive,
          // Material marks every stop with a dot; a chapter's pages would cover the track in them
          activeTickColor: 'transparent',
          inactiveTickColor: 'transparent',
        }}
        modifiers={[testTag(testID)]}
        onValueChange={(v) => {
          // Compose only reports when a drag ends, so the first change of a drag marks its start.
          if (!isSliding.current) {
            isSliding.current = true;
            onSlidingStart?.();
          }
          onValueChange(v);
        }}
        onValueChangeFinished={() => {
          isSliding.current = false;
          onSlidingEnd();
        }}>
        {look === 'line' ? (
          <>
            <ComposeSlider.Thumb>
              <Box modifiers={[size(LINE_THUMB, LINE_THUMB), clip(Shapes.Circle), background(colors.thumb)]} />
            </ComposeSlider.Thumb>
            <ComposeSlider.Track>
              <Row modifiers={[fillMaxWidth(), height(LINE_HEIGHT), clip(Shapes.RoundedCorner(LINE_HEIGHT / 2))]}>
                <Box modifiers={[weight(played), fillMaxHeight(), background(colors.active)]} />
                <Box modifiers={[weight(1 - played), fillMaxHeight(), background(colors.inactive)]} />
              </Row>
            </ComposeSlider.Track>
          </>
        ) : null}
      </ComposeSlider>
    </Host>
  );
};
