import React, { Fragment, memo, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, {
  css,
  useAnimatedScrollHandler,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Image as ExpoImage } from 'expo-image';
import { useIsFocused, useRouter } from 'expo-router';
import { MediaType } from '@/constants/types';
import { ROW } from '@/components/tv/TVRow';
import { Image } from '@/components/ui/Image';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { HUXStack, RippleButton } from '@/components/ui/ui-primitives';
import { IoniconsIcon } from '@/components/ui/Icons';
import { SkeletonGroup } from '@/components/ui/heroui';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { useScreenTopInset } from '@/hooks/useScreenTopInset';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { useHomeHeroStore } from '@/features/home/stores/useHomeHeroStore';
import { CardChip, toCardItems } from '@/components/media/CardList';
import { useMediaFeed } from '@/api/mediaQueries';
import { formatLabel, infoTitle, mediaDetails, type MediaItem } from '@/utils/media';
import { hexToRGB } from '@/utils/format';
import { heroParallax, pageIndex } from '@/utils/layout';
import { infoHref } from '@/utils/routes';

// The share of the screen the hero takes; the focused row fills the rest
const HERO_HEIGHT = 0.5;

const KeyHint = ({ keyLabel, label }: { keyLabel: string; label: string }) => (
  <HUXStack className="items-center gap-1.5">
    <View className="rounded-md border border-foreground/40 px-1.5 py-0.5">
      <Text className="font-urbanist text-xs text-foreground">{keyLabel}</Text>
    </View>
    <Text className="font-urbanist text-xs text-muted">{label}</Text>
  </HUXStack>
);

/** TV home: the focused card's title, details and synopsis over its backdrop, as TV apps show the focused title */
export const HomeHero = ({ mediaType }: { mediaType: MediaType }) => {
  const hero = useHomeHeroStore((state) => state.heroes[mediaType]);
  const theme = useCurrentTheme();
  const { height } = useShownWindowDimensions();

  return (
    <View testID="home-hero" style={{ height: height * HERO_HEIGHT }} className="justify-center">
      {hero?.image && (
        <View className="absolute bottom-0 right-0 top-0 w-[68%]">
          <Image source={hero.image} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          {/* Fades into the screen to the left and below, so the text stays readable */}
          <LinearGradient
            colors={[theme.screenBackground, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.6, y: 0 }}
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          />
          <LinearGradient
            colors={['transparent', theme.screenBackground]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0, y: 1 }}
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          />
        </View>
      )}
      {hero && (
        <View style={{ paddingLeft: ROW.padding * 2, maxWidth: '62%' }} className="gap-2">
          {hero.rank ? (
            <View className="flex-row">
              <CardChip tone="rank" label={`#${hero.rank} ${hero.kicker}`} />
            </View>
          ) : (
            <Text className="text-xs font-urbanist-bold uppercase tracking-widest text-warning">{hero.kicker}</Text>
          )}
          <Text className="text-4xl font-urbanist-extrabold text-foreground" numberOfLines={2}>
            {hero.title}
          </Text>
          {(hero.meta.length > 0 || !!hero.status) && (
            <HUXStack className="items-center gap-2.5">
              {hero.meta.map((part, index) => (
                <Fragment key={part}>
                  {index > 0 && <Text className="font-urbanist text-base text-subtle">|</Text>}
                  <Text className="font-urbanist text-base text-foreground">{part}</Text>
                </Fragment>
              ))}
              {!!hero.status && (
                <>
                  {hero.meta.length > 0 && <Text className="font-urbanist text-base text-subtle">|</Text>}
                  <Text className="font-urbanist text-base" style={{ color: theme.success }}>
                    {hero.status}
                  </Text>
                </>
              )}
            </HUXStack>
          )}
          {!!hero.description && (
            <Text className="font-urbanist text-sm leading-5 text-muted" numberOfLines={2}>
              {hero.description}
            </Text>
          )}
          <HUXStack className="mt-1 gap-4">
            <KeyHint keyLabel="OK" label={hero.holdHint ? 'Play' : 'Open'} />
            {hero.holdHint && <KeyHint keyLabel="Hold OK" label={hero.holdHint} />}
          </HUXStack>
        </View>
      )}
    </View>
  );
};

// The top of Trending: the phone's spotlight, which the Trending row then skips, and on TV the cards whose hero shows
// their rank
export const TOP_TRENDING = 5;
const SPOTLIGHT_INTERVAL_MS = 6000;
// The hero's height to the screen's width, and the most of the screen's height it may take
const SPOTLIGHT_ASPECT = 0.98;
const SPOTLIGHT_MAX_SHARE = 0.47;
// How far a picture trails its page as the pages turn: it moves at 82% of the swipe, inside a picture this much wider
const PAGE_PARALLAX = 0.18;
const DOT_FILL = css.keyframes({ from: { width: '0%' }, to: { width: '100%' } });
// A slow push in on the picture on screen, as streaming apps' heroes drift
const KEN_BURNS = css.keyframes({ from: { transform: [{ scale: 1 }] }, to: { transform: [{ scale: 1.08 }] } });
const TEXT_IN = css.keyframes({
  from: { opacity: 0, transform: [{ translateY: 14 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
});

const SpotlightPage = ({
  item,
  index,
  width,
  height,
  pageX,
  onScreen,
  drifts,
  onPress,
}: {
  item: MediaItem;
  index: number;
  width: number;
  height: number;
  pageX: SharedValue<number>;
  onScreen: boolean;
  drifts: boolean;
  onPress: () => void;
}) => {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (pageX.get() - index * width) * PAGE_PARALLAX }],
  }));
  // AniList results carry the cover's main colour, shown while the picture loads
  const tint = typeof item.color === 'string' ? item.color : undefined;
  return (
    <RippleButton
      testID="home-spotlight-card"
      onPress={onPress}
      focusScale={1}
      className="overflow-hidden rounded-none p-0"
      style={{ width, height, backgroundColor: tint }}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden>
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: -width * PAGE_PARALLAX,
            width: width * (1 + 2 * PAGE_PARALLAX),
          },
          style,
        ]}>
        <Animated.View
          style={{
            flex: 1,
            animationName: KEN_BURNS,
            animationDuration: SPOTLIGHT_INTERVAL_MS * 2,
            animationDirection: 'alternate',
            animationIterationCount: 'infinite',
            animationTimingFunction: 'ease-in-out',
            animationPlayState: drifts && onScreen ? 'running' : 'paused',
          }}>
          {/* The wide picture: AniList's banner or TMDB's backdrop, else the poster */}
          <Image
            source={(item.cover as string | undefined) || item.image}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            transition={400}
          />
        </Animated.View>
      </Animated.View>
    </RippleButton>
  );
};

/**
 * Phone home: the top of the tab's Trending feed as a full-bleed hero under the status bar, as streaming apps open. The
 * pictures turn by themselves and can be swiped; each trails its page (parallax) and drifts in slowly. As the page
 * scrolls the hero trails it at half speed and its text fades; a pull past the top stretches it. It reads the same
 * query as the Trending row, so it costs no request; if that feed fails, the row below says so and the hero keeps only
 * its bar.
 */
export const TrendingSpotlight = memo(
  ({
    mediaType,
    scrollY,
    onSearch,
    searchLabel,
  }: {
    mediaType: MediaType;
    scrollY: SharedValue<number>;
    onSearch: () => void;
    searchLabel: string;
  }) => {
    const router = useRouter();
    const theme = useCurrentTheme();
    const topInset = useScreenTopInset();
    const titleLanguage = useTitleLanguage();
    const { width, height: screenHeight } = useShownWindowDimensions();
    const height = Math.round(Math.min(width * SPOTLIGHT_ASPECT, screenHeight * SPOTLIGHT_MAX_SHARE));
    const scrollRef = useRef<ScrollViewInstance>(null);
    const pageX = useSharedValue(0);
    const [index, setIndex] = useState(0);
    const [dragging, setDragging] = useState(false);
    const feed = useMediaFeed<MediaItem>(mediaType, 'trending');
    const items = useMemo(() => toCardItems(feed.data?.pages[0]?.results).slice(0, TOP_TRENDING), [feed.data]);
    const focused = useIsFocused();
    const reducedMotion = useReducedMotion();
    // The dot on screen fills over its time and turns to the next picture as it ends: none with reduced motion, and
    // held while a finger is on the pictures or another tab or screen is shown
    const turns = !reducedMotion && items.length > 1;
    const held = dragging || !focused;

    // Clamped again here: the feed can arrive after the reaction last ran, with fewer pages than it saw
    const item = items[pageIndex(index * width, width, items.length)];
    const title = item ? (infoTitle(item, titleLanguage) ?? '') : '';
    // The redesign's quiet line under the title, as its "Demon Slayer | S01 E02"
    const meta = item
      ? [`#${index + 1} Trending`, formatLabel(item.type), mediaDetails(item, mediaType)].filter(Boolean)
      : [];

    const onPageScroll = useAnimatedScrollHandler((event) => {
      pageX.set(event.contentOffset.x);
    });
    // The picture more than half in, so the text and dot change during a swipe rather than once it has settled
    useAnimatedReaction(
      () => pageIndex(pageX.get(), width, items.length),
      (page, previous) => {
        if (page !== previous) scheduleOnRN(setIndex, page);
      },
      [width, items.length],
    );
    const heroStyle = useAnimatedStyle(() => {
      const { translateY, scale } = heroParallax(scrollY.get(), height);
      return { transform: [{ translateY }, { scale }] };
    });
    const textStyle = useAnimatedStyle(() => ({ opacity: heroParallax(scrollY.get(), height).opacity }));

    // The dots follow the scroll, so turning is only a scroll
    const turn = () => scrollRef.current?.scrollTo({ x: ((index + 1) % items.length) * width, animated: true });
    const open = (target: MediaItem) =>
      router.push(
        infoHref({
          mediaType,
          id: target.id,
          type: target.type,
          image: target.image,
          title: infoTitle(target, titleLanguage) ?? '',
        }),
      );
    const fadeBottom = [
      hexToRGB(theme.screenBackground, 0),
      hexToRGB(theme.screenBackground, 0.55),
      theme.screenBackground,
    ] as const;

    return (
      <View testID="home-spotlight" style={{ height }}>
        {/* Clips the hero below its foot, where it trails the page, but not above, where a pull stretches it */}
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 0, right: 0, top: -height, bottom: 0, overflow: 'hidden' }}>
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: height, height }, heroStyle]}>
            {feed.isLoading && !feed.data ? (
              <SkeletonGroup isLoading animation={false}>
                <SkeletonGroup.Item className="rounded-none" style={{ width, height }} />
              </SkeletonGroup>
            ) : (
              <Animated.ScrollView
                ref={scrollRef as never}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                scrollsToTop={false}
                onScroll={onPageScroll}
                scrollEventThrottle={16}
                onScrollBeginDrag={() => setDragging(true)}
                onScrollEndDrag={() => setDragging(false)}>
                {items.map((page, i) => (
                  <SpotlightPage
                    key={page.id}
                    item={page}
                    index={i}
                    width={width}
                    height={height}
                    pageX={pageX}
                    onScreen={i === index}
                    drifts={!reducedMotion && !held}
                    onPress={() => open(page)}
                  />
                ))}
              </Animated.ScrollView>
            )}
            {/* Dark behind the status bar and the bar's buttons */}
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']}
              style={{ position: 'absolute', left: 0, right: 0, top: 0, height: topInset + 96 }}
            />
          </Animated.View>
          {/* Fixed to the hero's foot rather than the picture, which trails the page down under it */}
          <LinearGradient
            pointerEvents="none"
            colors={fadeBottom}
            locations={[0, 0.6, 1]}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.55 }}
          />
        </View>

        {/* The bar: the app's mark, and search */}
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0 flex-row items-center justify-between px-4"
          style={{ top: topInset + 6 }}>
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel="uwumi"
            className="overflow-hidden"
            style={{ width: 60, height: 28 }}>
            {/* The notification icon's mark, cropped to the face */}
            <ExpoImage
              source={require('../../../../assets/images/notification.png')}
              tintColor="#ffffff"
              style={{ width: 60, height: 60, marginTop: -15 }}
            />
          </View>
          <RippleButton
            testID="home-search"
            accessibilityLabel={searchLabel}
            onPress={onSearch}
            className="size-10 items-center justify-center rounded-full p-0">
            <IoniconsIcon name="search-outline" size={23} color="#ffffff" />
          </RippleButton>
        </View>

        {item && (
          <Animated.View pointerEvents="box-none" className="absolute inset-x-0 bottom-2 gap-3 px-5" style={textStyle}>
            {/* Keyed by the picture on screen, so each turn's text rises in */}
            <Animated.View
              key={item.id}
              accessible
              accessibilityRole="button"
              accessibilityLabel={[`Number ${index + 1} in trending`, title, ...meta.slice(1)].join(', ')}
              accessibilityActions={[{ name: 'activate' }]}
              onAccessibilityAction={() => open(item)}
              className="gap-1"
              style={
                reducedMotion
                  ? undefined
                  : { animationName: TEXT_IN, animationDuration: 450, animationTimingFunction: 'ease-out' }
              }>
              <Text
                className="font-urbanist-extrabold text-[32px] uppercase leading-[34px] text-white"
                style={styles.shadow}
                numberOfLines={2}>
                {title}
              </Text>
              <Text className="font-urbanist-medium text-[13px] text-white/85" style={styles.shadow} numberOfLines={1}>
                {meta.join(' | ')}
              </Text>
            </Animated.View>
            {items.length > 1 && (
              <View
                className="flex-row justify-center gap-1.5"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants">
                {items.map((dot, i) => (
                  <Animated.View
                    key={dot.id}
                    className={`overflow-hidden rounded-full ${i === index && !turns ? 'bg-white' : 'bg-white/30'}`}
                    style={{
                      height: 3,
                      width: i === index ? 14 : 4,
                      transitionProperty: 'width',
                      transitionDuration: 250,
                    }}>
                    {i === index && turns && (
                      <Animated.View
                        className="h-full rounded-full bg-white"
                        style={{
                          animationName: DOT_FILL,
                          animationDuration: SPOTLIGHT_INTERVAL_MS,
                          animationTimingFunction: 'linear',
                          // Repeating, so a turn cut short by a finger, landing back on this picture, turns again later
                          animationIterationCount: 'infinite',
                          animationPlayState: held ? 'paused' : 'running',
                        }}
                        onCSSAnimationIteration={turn}
                      />
                    )}
                  </Animated.View>
                ))}
              </View>
            )}
          </Animated.View>
        )}
      </View>
    );
  },
);
TrendingSpotlight.displayName = 'TrendingSpotlight';

const styles = StyleSheet.create({
  shadow: { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
});
