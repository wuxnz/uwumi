import React, { type ReactElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Fade,
  SettingsMenu,
  Subtitle,
  Title,
  VideoPlayer,
  usePictureInPicture,
  useVideoSelector,
  type ProgressBarProps,
  type SettingsMenuSlots,
  type SubtitleTrack,
  type TitleProps,
} from 'react-native-video-toolkit';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { FONT } from '@/lib/fonts';

// The concept's player: dark falls at the top and foot, and a frosted pill holding the seek bar and its buttons
const TOP_FALL = ['rgba(0,0,0,0.72)', 'rgba(0,0,0,0)'] as const;
const FOOT_FALL = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)'] as const;
const EDGE = 20;
const PILL_RADIUS = 24;
const PILL_HEIGHT = 52;

interface PlayerControlsProps {
  title?: string;
  titleProps?: Omit<TitleProps, 'text'>;
  subtitle?: string;
  progressBarProps?: ProgressBarProps;
  pinSubtitleTrack?: (track: SubtitleTrack) => boolean;
  /** The settings menu's own rows and views (servers, subtitle files, subtitle style) */
  settings?: SettingsMenuSlots;
  /** Before the title: the back button */
  back?: ReactElement;
  /** The top's right end: Cast, Episodes */
  actions?: ReactNode;
  /** Above the pill, at its right: the "+85s" jump */
  aboveBar?: ReactNode;
  /** Either side of the play button: the previous and next episodes */
  previous?: ReactElement;
  next?: ReactElement;
}

/** Shown with the controls; the centre also hides while buffering, behind the spinner */
const ControlsFade = ({
  offsetY = 0,
  hideWhileBuffering = false,
  style,
  children,
}: {
  offsetY?: number;
  hideWhileBuffering?: boolean;
  style?: object;
  children: ReactNode;
}) => {
  const shown = useVideoSelector((state) => state.controlsVisible && !(hideWhileBuffering && state.buffering));
  return (
    <Fade shown={shown} offsetY={offsetY} style={style}>
      {children}
    </Fade>
  );
};

/** Picture-in-picture, where the device and the settings allow it */
const PictureInPicture = () => {
  const { supported } = usePictureInPicture();
  const enabled = useVideoSelector((state) => state.config.enablePictureInPicture);
  return supported && enabled ? <VideoPlayer.PictureInPictureButton /> : null;
};

/**
 * Phones: the redesign concept's player controls, in place of the toolkit's `DefaultLayout` (TV keeps that). The
 * title at the top left, play in the middle, and at the foot one frosted pill with the time either side of the seek
 * bar and the subtitle, settings and picture-in-picture buttons after it. Built from the toolkit's parts, so its test
 * IDs are the toolkit's own (`video-title`, `video-play-button`, `video-settings-button`, `video-time-current`, …).
 */
export const PlayerControls = ({
  title,
  titleProps,
  subtitle,
  progressBarProps,
  pinSubtitleTrack,
  settings,
  back,
  actions,
  aboveBar,
  previous,
  next,
}: PlayerControlsProps) => {
  const playIconSize = useVideoSelector((state) => state.theme.iconSizes.lg);

  return (
    <>
      <View style={[StyleSheet.absoluteFill, styles.passTouches]}>
        {/* Under the controls, as the toolkit's own scrim is */}
        <VideoPlayer.Overlay withControls pointerEvents="none" style={styles.underControls}>
          <View style={[StyleSheet.absoluteFill, styles.dim]} />
          <LinearGradient colors={TOP_FALL} style={styles.topFall} />
          <LinearGradient colors={FOOT_FALL} style={styles.footFall} />
        </VideoPlayer.Overlay>
        <VideoPlayer.Controls>
          <View style={styles.area}>
            <ControlsFade offsetY={-40} style={styles.top}>
              <View style={styles.titleRow}>
                {back}
                <View style={styles.titleColumn}>
                  {!!title && (
                    <Title
                      text={title}
                      testID="video-title"
                      {...titleProps}
                      style={[{ fontFamily: FONT.semibold, fontSize: 16 }, titleProps?.style]}
                    />
                  )}
                  {!!subtitle && (
                    <Subtitle text={subtitle} testID="video-subtitle" style={{ fontFamily: FONT.medium }} />
                  )}
                </View>
              </View>
              <View style={styles.row}>{actions}</View>
            </ControlsFade>

            <View style={styles.center} pointerEvents="box-none">
              <ControlsFade hideWhileBuffering>
                <View style={styles.row}>
                  {previous}
                  <VideoPlayer.PlayButton size={playIconSize} />
                  {next}
                </View>
              </ControlsFade>
            </View>

            <ControlsFade offsetY={40} style={styles.bottom}>
              <View style={styles.aboveBar}>{aboveBar}</View>
              <View style={styles.pill}>
                <VideoPlayer.TimeDisplay type="current" fontSize={13} />
                <View style={styles.bar}>
                  <VideoPlayer.ProgressBar {...progressBarProps} />
                </View>
                <VideoPlayer.TimeDisplay type="duration" fontSize={13} />
                <VideoPlayer.SubtitleToggleButton />
                <SettingsMenu pinSubtitleTrack={pinSubtitleTrack} slots={settings} />
                <PictureInPicture />
              </View>
            </ControlsFade>
          </View>
        </VideoPlayer.Controls>
      </View>
      {/* The spinner shows itself only while buffering */}
      <View style={[StyleSheet.absoluteFill, styles.noTouches]}>
        <VideoPlayer.LoadingSpinner />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  passTouches: { pointerEvents: 'box-none' },
  noTouches: { pointerEvents: 'none' },
  underControls: { zIndex: 0 },
  dim: { backgroundColor: 'rgba(0,0,0,0.2)' },
  topFall: { position: 'absolute', top: 0, left: 0, right: 0, height: 150 },
  footFall: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 170 },
  area: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: EDGE,
    paddingTop: 14,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 6 },
  titleColumn: { flexShrink: 1 },
  center: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', zIndex: 9999 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 2, paddingHorizontal: EDGE, paddingBottom: 14 },
  aboveBar: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: PILL_HEIGHT,
    paddingHorizontal: 16,
    borderRadius: PILL_RADIUS,
    backgroundColor: 'rgba(22,22,22,0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  bar: { flex: 1, justifyContent: 'center' },
});
