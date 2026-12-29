import React, { createContext, useContext, useState } from 'react';
import { Text, TVFocusGuideView, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import { splitSectionTitle } from '@/utils/format';
import { revealProgress } from '@/utils/layout';
import { isTV, tvFocusScrollProps, TV_SNAP_CENTER } from '@/utils/tv';
import { MEDIUM_WIDTH } from '@/utils/layout';
import { HUXStack } from '@/components/ui/ui-primitives';
import { List } from '@/components/ui/List';
import { fadeIn as cardIn, fadeOut as cardOut, motionStyles, closeGap } from '@/utils/motion';

/** The home rows' layout, shared so they line up */
export const ROW = {
  padding: 12,
  // TV: a focused card grows 5% and its ring sits 6 pt outside it, which a phone's gap can't hold
  gap: isTV ? 20 : 8,
  maxItems: 10,
  // TV: room for the scale and the ring above and below, which the list would otherwise clip
  verticalPadding: isTV ? 16 : 0,
};

const ROW_SNAP_OFFSET = 4;

/**
 * How many row cards show across: `perScreen` on a phone, where the fraction leaves part of the next one showing, so the
 * row reads as one that scrolls. A wider window fits more, about as wide as at 600 pt, with the same fraction showing.
 */
export const cardsAcross = (screenWidth: number, perScreen: number) =>
  isTV || screenWidth < MEDIUM_WIDTH
    ? perScreen
    : Math.floor((perScreen * screenWidth) / MEDIUM_WIDTH) + (perScreen % 1);

/** A row card's width, `cardsAcross` of them on screen */
export const rowCardWidth = (screenWidth: number, perScreen: number) => {
  const across = cardsAcross(screenWidth, perScreen);
  return (screenWidth - ROW.padding - ROW.gap * Math.floor(across)) / across;
};

/** Whether the screen sits beside TVTabs' rail, which Left at a row's first card should reach */
export const TVRailContext = createContext(false);

/**
 * The scroll view a screen's rows sit directly in: its offset and height. Given one, each row fades and rises in as it
 * scrolls up into view (phones; TV scrolls by focus, which this would fight)
 */
export const ScrollRevealContext = createContext<{ offset: SharedValue<number>; height: SharedValue<number> } | null>(
  null,
);

const REVEAL_DISTANCE = 140;
const REVEAL_RISE = 28;

/** A row that rises in as it scrolls into view, read from the screen's `ScrollRevealContext` */
const Reveal = ({ testID, children }: { testID: string; children: React.ReactNode }) => {
  const scroll = useContext(ScrollRevealContext);
  const reducedMotion = useReducedMotion();
  const [top, setTop] = useState<number | null>(null);
  const enabled = !!scroll && !reducedMotion && !isTV;
  const style = useAnimatedStyle(() => {
    // Until measured, or with nothing to read, the row stays as it is
    if (!enabled || !scroll || top === null || scroll.height.get() === 0) return { opacity: 1, transform: [] };
    const progress = revealProgress(scroll.offset.get() + scroll.height.get(), top, REVEAL_DISTANCE);
    return { opacity: progress, transform: [{ translateY: (1 - progress) * REVEAL_RISE }] };
  });
  return (
    <Animated.View
      testID={testID}
      className="gap-2"
      style={style}
      onLayout={enabled ? ({ nativeEvent }) => setTop(nativeEvent.layout.y) : undefined}
      scrollSnapOffset={isTV ? ROW_SNAP_OFFSET : undefined}>
      {children}
    </Animated.View>
  );
};

/** A row's heading: on phones its first word bold and the rest light, as "**Continue** watching" */
const RowTitle = ({ title }: { title: string }) => {
  if (isTV) return <Text className="text-xl font-urbanist-bold text-foreground">{title}</Text>;
  const [lead, rest] = splitSectionTitle(title);
  return (
    <Text className="font-urbanist text-[19px] text-foreground" numberOfLines={1}>
      <Text className="font-urbanist-semibold">{lead}</Text>
      <Text className="font-urbanist">{rest}</Text>
    </Text>
  );
};

/**
 * Container for a horizontal row of cards. On TV, focus can't slip out of the row sideways at either end (except
 * left into the tab rail), and coming back to the row lands on the card that was focused last
 */
const TVRow = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  const besideRail = useContext(TVRailContext);
  return isTV ? (
    <TVFocusGuideView autoFocus trapFocusLeft={!besideRail} trapFocusRight style={style}>
      {children}
    </TVFocusGuideView>
  ) : (
    <View style={style}>{children}</View>
  );
};

interface CardRowProps<T> {
  testID: string;
  title: string;
  /** Beside the title, e.g. "See more" */
  action?: React.ReactNode;
  /** A card's height with its caption; the row adds its padding */
  cardHeight: number;
  items: T[];
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => React.ReactElement;
  itemStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactElement | null;
  /** In place of the cards, while they load or when they fail */
  placeholder?: React.ReactNode;
  /** The cards are drawn: a TV card can take the focus from here on, as one that asks sooner loses it */
  onLoad?: () => void;
  /** The cards fade in as they take `placeholder`'s place */
  fadeIn?: boolean;
  /**
   * For a few cards the user removes and brings back: a card fades in and out and the others move over. They sit in a
   * plain scroll view, as layout animations on FlashList cells crash Fabric.
   */
  animateChanges?: boolean;
}

/** A home row: its title, then the cards, scrolling sideways */
export const CardRow = <T,>({
  testID,
  title,
  action,
  cardHeight,
  items,
  keyExtractor,
  renderItem,
  itemStyle,
  footer = null,
  placeholder,
  onLoad,
  fadeIn = false,
  animateChanges = false,
}: CardRowProps<T>) => {
  const reducedMotion = useReducedMotion();
  const cards = (
    <TVRow style={{ height: cardHeight + ROW.verticalPadding * 2 }}>
      {animateChanges ? (
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollsToTop={false}
          contentContainerStyle={{
            paddingHorizontal: ROW.padding,
            paddingVertical: ROW.verticalPadding,
            gap: ROW.gap,
          }}
          {...tvFocusScrollProps(ROW.padding)}
          onLayout={onLoad && (() => onLoad())}>
          <LayoutAnimationConfig skipEntering>
            {items.map((item, index) => (
              <Animated.View
                key={keyExtractor(item, index)}
                style={itemStyle}
                scrollSnapAlign={TV_SNAP_CENTER}
                layout={closeGap}
                entering={cardIn}
                exiting={cardOut}>
                {renderItem(item, index)}
              </Animated.View>
            ))}
          </LayoutAnimationConfig>
          {footer}
        </Animated.ScrollView>
      ) : (
        <List<T>
          horizontal
          data={items}
          keyExtractor={keyExtractor}
          showsHorizontalScrollIndicator={false}
          scrollsToTop={false}
          contentContainerStyle={{ paddingHorizontal: ROW.padding, paddingVertical: ROW.verticalPadding }}
          {...tvFocusScrollProps(ROW.padding)}
          // FlashList ignores `gap` in contentContainerStyle
          ItemSeparatorComponent={() => <View style={{ width: ROW.gap }} />}
          renderItem={({ item, index }) => (
            <View style={itemStyle} scrollSnapAlign={TV_SNAP_CENTER}>
              {renderItem(item, index)}
            </View>
          )}
          ListFooterComponent={footer}
          onLoad={onLoad}
        />
      )}
    </TVRow>
  );

  return (
    // TV: a row lands with its title at the top of the scroll area; centred, a row as tall as the area below the home
    // hero would cut its title off
    <Reveal testID={testID}>
      <HUXStack className="items-center justify-between" style={{ paddingLeft: ROW.padding + 4 }}>
        <RowTitle title={title} />
        {action}
      </HUXStack>
      {placeholder ??
        (fadeIn && !reducedMotion ? <Animated.View style={motionStyles.fadeIn}>{cards}</Animated.View> : cards)}
    </Reveal>
  );
};
