import React, { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import {
  VideoProvider,
  defaultTheme,
  usePlaybackRate,
  useVideoSelector,
  type SheetProps,
} from 'react-native-video-toolkit';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { PLAYBACK_RATES, usePlayerSettingsStore, useSubtitleStyle } from '@/stores/usePlayerSettingsStore';
import { BottomSheet } from '@/components/native/sheet/BottomSheet';
import { Slider } from '@/features/watch/components/slider/Slider';
import { isTV } from '@/utils/tv';
import { liftedSubtitles, subtitlesTheme } from '@/utils/subtitleStyle';
import { FONT } from '@/lib/fonts';

export const VIDEO_PORTAL_HOST = 'video-player';

const VideoSheet = ({ open, onOpenChange, children, style }: SheetProps) => (
  <BottomSheet open={open} onOpenChange={onOpenChange}>
    <View style={[{ width: '100%' }, style]}>{children}</View>
  </BottomSheet>
);

// TV keeps the toolkit's side panel: the native sheet takes Back as "close", so Back in a submenu would close the whole
// menu instead of going up one level, and its header scrolls away on a half-height sheet
const videoComponents = isTV ? { Slider } : { Sheet: VideoSheet, Slider };

// The player keeps its speed for the session; it starts at the default speed, and moves to a new default
const DefaultSpeed = () => {
  const defaultSpeed = usePlayerSettingsStore((state) => state.defaultSpeed);
  const { setPlaybackRate } = usePlaybackRate();
  useEffect(() => setPlaybackRate(defaultSpeed), [defaultSpeed, setPlaybackRate]);
  return null;
};

// Android phones: subtitles rise above the player's controls while they show (iOS's padding would pin the cue)
const LIFTS_SUBTITLES = Platform.OS === 'android' && !isTV;

/** Reports the player's controls showing and hiding, from inside the provider that knows */
const ControlsVisibility = ({ onChange }: { onChange: (visible: boolean) => void }) => {
  const visible = useVideoSelector((state) => state.controlsVisible);
  useEffect(() => onChange(visible), [visible, onChange]);
  return null;
};

export const AppVideoProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useCurrentTheme();
  const rotateToLandscape = usePlayerSettingsStore((state) => state.rotateToLandscape);
  const controlsHideMs = usePlayerSettingsStore((state) => state.controlsHideMs);
  const pipButton = usePlayerSettingsStore((state) => state.pipButton);
  const doubleTapSeek = usePlayerSettingsStore((state) => state.doubleTapSeek);
  const subtitleStyle = useSubtitleStyle();
  const [controlsVisible, setControlsVisible] = useState(false);
  const config = useMemo(
    () => ({
      enableFullscreen: false,
      enablePictureInPicture: pipButton,
      enableScreenRotation: rotateToLandscape,
      autoHideDelay: controlsHideMs,
      enableDoubleTapGestures: doubleTapSeek,
      playbackRates: PLAYBACK_RATES,
    }),
    [pipButton, rotateToLandscape, controlsHideMs, doubleTapSeek],
  );
  const videoTheme = useMemo(
    () => ({
      colors: {
        ...defaultTheme.colors,
        // White on a see-through track, as the board's player draws it over any frame
        sliderTrackActive: '#ffffff',
        sliderTrackInactive: 'rgba(255, 255, 255, 0.28)',
        sliderTrackCache: 'rgba(255, 255, 255, 0.5)',
        sliderThumb: '#ffffff',
        spinner: theme.accent,
        menuBackground: theme.sheetBackground,
        menuBorder: theme.border,
        buttonPrimaryBackground: theme.accent,
        buttonPrimaryText: theme.accentForeground,
        buttonSecondaryBorder: theme.border,
        // Intro and outro marks on the seek bar, lighter than the unplayed track
        sliderSegment: 'rgba(255, 255, 255, 0.6)',
        scrim: 'rgba(0, 0, 0, 0.5)',
      },
      subtitles: LIFTS_SUBTITLES
        ? liftedSubtitles(subtitlesTheme(subtitleStyle), controlsVisible)
        : subtitlesTheme(subtitleStyle),
      // The player's own text (times, the settings menu, Up next) in the app's face
      fonts: { regular: FONT.regular, medium: FONT.medium, semibold: FONT.semibold, bold: FONT.bold },
    }),
    [theme, subtitleStyle, controlsVisible],
  );
  return (
    <VideoProvider theme={videoTheme} config={config} components={videoComponents} portalHost={VIDEO_PORTAL_HOST}>
      <DefaultSpeed />
      {LIFTS_SUBTITLES && <ControlsVisibility onChange={setControlsVisible} />}
      {children}
    </VideoProvider>
  );
};
