import React, { memo, useRef, useState } from 'react';
import { PixelRatio } from 'react-native';
import { Box, Host, Row, Slider as ComposeSlider } from '@expo/ui/jetpack-compose';
import {
  background,
  clip,
  fillMaxHeight,
  fillMaxWidth,
  height,
  offset,
  onSizeChanged,
  Shapes,
  size,
  testID as testTag,
  weight,
  width as widthModifier,
} from '@expo/ui/jetpack-compose/modifiers';
import type { NativeSliderProps } from './NativeSlider';
import { useMaterialHost } from '@/components/native/materialHost';

// Material 3's track: 16 dp tall, fully rounded at its ends and 2 dp inside, kept clear of the thumb by half the
// 4 dp thumb and a 6 dp gap
const MATERIAL_TRACK: TrackShape = { height: 16, outerRadius: 8, innerRadius: 2, thumbClearance: 8, gap: 4 };
// The redesign's player bar: a thin rounded line under a small round thumb, which covers the join
const LINE_HEIGHT = 4;
const LINE_THUMB = 14;
const LINE_TRACK: TrackShape = { height: LINE_HEIGHT, outerRadius: 2, innerRadius: 1, thumbClearance: 0, gap: 3 };

interface TrackShape {
  height: number;
  outerRadius: number;
  innerRadius: number;
  thumbClearance: number;
  gap: number;
}

interface Piece {
  start: number;
  end: number;
  active: boolean;
}

/**
 * The track's pieces in dp from its start, played and unplayed either side of the thumb and cut at `cuts` (dp). iOS cuts
 * its track the same way natively (`SliderTrackPiece.swift`), with no gap at its thumb, which covers the join.
 */
const trackPieces = (thumb: number, trackWidth: number, cuts: number[], shape: TrackShape): Piece[] => {
  // A segment ending a moment before the video does would leave a sliver shorter than the track's round end
  const inner = cuts
    .filter((cut) => cut >= shape.outerRadius && cut <= trackWidth - shape.outerRadius)
    .sort((a, b) => a - b);
  const ranges: Piece[] = [
    { start: 0, end: thumb - shape.thumbClearance, active: true },
    { start: thumb + shape.thumbClearance, end: trackWidth, active: false },
  ];
  const pieces: Piece[] = [];
  for (const range of ranges) {
    let start = range.start;
    for (const cut of inner) {
      if (cut <= start || cut >= range.end) continue;
      pieces.push({ ...range, start, end: cut - shape.gap / 2 });
      start = cut + shape.gap / 2;
    }
    pieces.push({ ...range, start });
  }
  return pieces.filter((piece) => piece.end - piece.start >= 1);
};

// Memoized, so only the pieces beside a moving thumb update their native views
const TrackPiece = memo(function TrackPiece({
  start,
  end,
  color,
  startRadius,
  endRadius,
}: {
  start: number;
  end: number;
  color: string;
  startRadius: number;
  endRadius: number;
}) {
  return (
    <Box
      modifiers={[
        offset(start, 0),
        widthModifier(end - start),
        fillMaxHeight(),
        clip(
          Shapes.RoundedCorner({
            topStart: startRadius,
            bottomStart: startRadius,
            topEnd: endRadius,
            bottomEnd: endRadius,
          }),
        ),
        background(color),
      ]}
    />
  );
});

const SegmentedTrack = ({
  thumb,
  trackWidth,
  cuts,
  colors,
  shape,
  onWidthChange,
}: {
  thumb: number;
  trackWidth: number;
  cuts: number[];
  colors: NativeSliderProps['colors'];
  shape: TrackShape;
  onWidthChange: (width: number) => void;
}) => {
  const pieces = trackPieces(
    thumb,
    trackWidth,
    cuts.map((cut) => cut * trackWidth),
    shape,
  );
  return (
    <Box modifiers={[fillMaxWidth(), height(shape.height), onSizeChanged((layout) => onWidthChange(layout.width))]}>
      {trackWidth ? (
        pieces.map((piece, index) => (
          <TrackPiece
            key={index}
            start={piece.start}
            end={piece.end}
            color={piece.active ? colors.active : colors.inactive}
            startRadius={piece.start <= 0 ? shape.outerRadius : shape.innerRadius}
            endRadius={piece.end >= trackWidth ? shape.outerRadius : shape.innerRadius}
          />
        ))
      ) : (
        // Until Compose reports the track's width: the whole track, rather than none for a frame
        <Box
          modifiers={[
            fillMaxWidth(),
            fillMaxHeight(),
            clip(Shapes.RoundedCorner(shape.outerRadius)),
            background(colors.inactive),
          ]}
        />
      )}
    </Box>
  );
};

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
  segments,
  onValueChange,
  onSlidingStart,
  onSlidingEnd,
}: NativeSliderProps) => {
  const isSliding = useRef(false);
  const materialHost = useMaterialHost();
  // Compose counts the stops between the ends
  const steps = step ? Math.max(0, Math.round((max - min) / step) - 1) : 0;
  // @expo/ui's slider (SliderView.kt) keeps the thumb where it was dropped until `value` changes, so the track's gap
  // follows it the same way
  const [drag, setDrag] = useState<{ value: number; sliding: boolean } | null>(null);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (drag && !drag.sliding) setDrag(null);
  }
  const [trackWidth, setTrackWidth] = useState(0);
  const span = max - min;
  const fraction = Math.min(1, Math.max(0, ((drag?.value ?? value) - min) / span));
  // Compose places the thumb on a whole pixel, so the track is drawn again only once the thumb reaches another; while
  // playing, most progress updates move it less than that
  const thumb = Math.round(fraction * trackWidth * PixelRatio.get()) / PixelRatio.get();
  const cuts = (segments ?? []).flatMap(({ start, end }) => [(start - min) / span, (end - min) / span]);
  // Compose's weights must be above 0, so an empty or full bar keeps a sliver of the other side
  const played = Math.min(0.9999, Math.max(0.0001, fraction));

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
          setDrag({ value: v, sliding: true });
          onValueChange(v);
        }}
        onValueChangeFinished={() => {
          // Compose also finishes a tap that changed nothing, which started no slide
          if (!isSliding.current) return;
          isSliding.current = false;
          setDrag((current) => current && { ...current, sliding: false });
          onSlidingEnd();
        }}>
        {look === 'line' ? (
          <>
            <ComposeSlider.Thumb>
              <Box modifiers={[size(LINE_THUMB, LINE_THUMB), clip(Shapes.Circle), background(colors.thumb)]} />
            </ComposeSlider.Thumb>
            <ComposeSlider.Track>
              {cuts.length ? (
                <SegmentedTrack
                  thumb={thumb}
                  trackWidth={trackWidth}
                  cuts={cuts}
                  colors={colors}
                  shape={LINE_TRACK}
                  onWidthChange={setTrackWidth}
                />
              ) : (
                <Row
                  modifiers={[
                    fillMaxWidth(),
                    height(LINE_HEIGHT),
                    clip(Shapes.RoundedCorner(LINE_HEIGHT / 2)),
                    onSizeChanged((layout) => setTrackWidth(layout.width)),
                  ]}>
                  <Box modifiers={[weight(played), fillMaxHeight(), background(colors.active)]} />
                  <Box modifiers={[weight(1 - played), fillMaxHeight(), background(colors.inactive)]} />
                </Row>
              )}
            </ComposeSlider.Track>
          </>
        ) : cuts.length ? (
          <ComposeSlider.Track>
            <SegmentedTrack
              thumb={thumb}
              trackWidth={trackWidth}
              cuts={cuts}
              colors={colors}
              shape={MATERIAL_TRACK}
              onWidthChange={setTrackWidth}
            />
          </ComposeSlider.Track>
        ) : null}
      </ComposeSlider>
    </Host>
  );
};
