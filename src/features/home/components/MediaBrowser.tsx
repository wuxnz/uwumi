import React, { memo, useCallback, useMemo, useState, type ReactNode } from 'react';
import { SETTINGS_SCREENS, searchHref } from '@/utils/routes';
import { View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useIsFocused, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MediaStatus } from 'react-native-consumet/core';
import { SearchField } from '@/components/ui/heroui';
import { MediaType } from '@/constants/types';
import { mediaFeedKey, mediaFeeds } from '@/api/mediaQueries';
import { formatLabel, infoTitle, mediaDetails, mediaTypeLabel, scoreLabel, type MediaItem } from '@/utils/media';
import { descriptionText } from '@/utils/format';
import { cachedMediaInfo } from '@/api/infoQueries';
import { useUnwatchedCounts } from '@/api/favoriteQueries';
import { useFavoriteStore } from '@/stores/useFavoriteStore';
import { isTV, tvFocusScrollProps, TV_SNAP_CENTER } from '@/utils/tv';
import { MediaCarousel } from '@/components/media/MediaCarousel';
import { ScrollRevealContext } from '@/components/tv/TVRow';
import {
  ContinueReadingRow,
  ContinueWatchingRow,
  useContinueWatchingItems,
  type ContinueWatchingFocus,
} from '@/features/history/components/ContinueWatchingRow';
import { continueWatchingStatus, continueWatchingTitle } from '@/features/history/hooks/useHistory';
import { RippleButton, ThemedView } from '@/components/ui/ui-primitives';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { HomeHero, TOP_TRENDING, TrendingSpotlight } from './HomeHero';
import { HomeAnnouncement } from '@/features/announcements/components/AnnouncementCard';
import { AutoBackupCard } from '@/features/data/components/AutoBackupCard';
import { useHomeHeroStore } from '@/features/home/stores/useHomeHeroStore';
import { PerfProfiler } from '@/perf/perfHarness';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { ThemedRefreshControl } from '@/components/ui/ThemedRefreshControl';
import { motionStyles, closeGap } from '@/utils/motion';

interface MediaBrowserProps {
  mediaType: MediaType;
}

const FEED_TITLES = { trending: 'Trending', popular: 'Popular' } as const;

/** Favorites with episodes out since the viewer last caught up, newest favorite first. Hidden when there are none. */
const NewFromFavoritesRow = memo(
  ({ mediaType, onItemFocus }: { mediaType: MediaType; onItemFocus?: (item: MediaItem, index: number) => void }) => {
    const router = useRouter();
    const allFavorites = useFavoriteStore((state) => state.favorites);
    const favorites = useMemo(
      () => allFavorites.filter((item) => item.mediaType === mediaType).reverse(),
      [allFavorites, mediaType],
    );
    const unwatched = useUnwatchedCounts(favorites, { startedOnly: true });
    const items = useMemo(() => favorites.filter((item) => unwatched.has(item)), [favorites, unwatched]);
    const openFavorites = useCallback(() => router.push(SETTINGS_SCREENS.favorites.href), [router]);
    const reducedMotion = useReducedMotion();

    if (items.length === 0) return null;
    return (
      <Animated.View style={reducedMotion ? undefined : motionStyles.fadeIn}>
        <MediaCarousel
          title="New from your favorites"
          items={items}
          mediaType={mediaType}
          badges={unwatched}
          onAll={openFavorites}
          onItemFocus={onItemFocus}
        />
      </Animated.View>
    );
  },
);
NewFromFavoritesRow.displayName = 'NewFromFavoritesRow';

const MediaBrowserView: React.FC<MediaBrowserProps> = ({ mediaType }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const label = mediaTypeLabel(mediaType);

  const rows = useMemo(() => mediaFeeds(mediaType).map((feed) => ({ feed, title: FEED_TITLES[feed] })), [mediaType]);
  // TV starts on the first Continue watching card when there is one, else on the first feed's
  const hasContinueRow = useContinueWatchingItems(mediaType).length > 0;
  const showHero = useHomeHeroStore((state) => state.show);
  const titleLanguage = useTitleLanguage();

  // `ranked`: the row is Trending, whose top cards show their place
  const heroFromCard =
    (kicker: string, ranked = false) =>
    (item: MediaItem, index: number) =>
      showHero(mediaType, {
        kicker,
        rank: ranked && index < TOP_TRENDING ? index + 1 : undefined,
        title: infoTitle(item, titleLanguage) ?? '',
        meta: [
          scoreLabel(item.rating as number | undefined),
          formatLabel(item.type),
          mediaDetails(item, mediaType),
        ].filter((part): part is string => !!part),
        status: item.status === MediaStatus.ONGOING ? 'Releasing' : undefined,
        description: descriptionText(item.description),
        image: (item.cover as string | undefined) || item.image,
      });

  const heroFromHistory: ContinueWatchingFocus = (entry, { isCompleted, minutesLeft }) => {
    const info = cachedMediaInfo(queryClient, { ...entry.infoParams, mediaType: entry.mediaType });
    showHero(mediaType, {
      kicker: 'Continue watching',
      title: continueWatchingTitle(entry),
      meta: [...continueWatchingStatus(entry, isCompleted), ...(minutesLeft ? [`${minutesLeft} min left`] : [])],
      description: info ? descriptionText(info.description) : entry.watchParams.title,
      image: info?.cover || entry.watchParams.poster || entry.showImage,
      holdHint: 'Go to show, mark watched, remove',
    });
  };

  // The feed's scroll, which the hero's parallax and the rows' scroll-in read on the UI thread
  const scrollY = useSharedValue(0);
  const scrollHeight = useSharedValue(0);
  const reveal = useMemo(() => ({ offset: scrollY, height: scrollHeight }), [scrollY, scrollHeight]);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const openSearch = useCallback(() => {
    router.push(searchHref(mediaType));
  }, [router, mediaType]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all(rows.map(({ feed }) => queryClient.refetchQueries({ queryKey: mediaFeedKey(mediaType, feed) })));
    setRefreshing(false);
  }, [queryClient, rows, mediaType]);

  const feed = (
    <Animated.ScrollView
      testID="home-feed"
      contentContainerClassName={isTV ? 'gap-6 pb-32' : 'gap-5 pb-32'}
      showsVerticalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onLayout={({ nativeEvent }) => scrollHeight.set(nativeEvent.layout.height)}
      {...tvFocusScrollProps(16)}
      refreshControl={isTV ? undefined : <ThemedRefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      {isTV ? (
        // Looks like the search field but only opens the search screen, so the keyboard never opens here
        <View scrollSnapAlign={TV_SNAP_CENTER}>
          <OfflineBanner />
          {/* No focus scale: it spans the screen, so growing would push it past the edges */}
          <RippleButton testID="home-search" onPress={openSearch} className="mx-3 mt-3 p-0 rounded-2xl" focusScale={1}>
            <View pointerEvents="none">
              <SearchField value="">
                <SearchField.Group>
                  <SearchField.SearchIcon />
                  <SearchField.Input editable={false} focusable={false} placeholder={`Search ${label.toLowerCase()}`} />
                </SearchField.Group>
              </SearchField>
            </View>
          </RippleButton>
        </View>
      ) : (
        <View>
          <TrendingSpotlight
            mediaType={mediaType}
            scrollY={scrollY}
            onSearch={openSearch}
            searchLabel={`Search ${label.toLowerCase()}`}
          />
          <OfflineBanner />
        </View>
      )}

      <HomeAnnouncement />
      {!isTV && <AutoBackupCard />}

      {/* Moves up into the room the cards above leave as they go */}
      <Animated.View className="gap-6" layout={closeGap}>
        {mediaType === MediaType.MANGA ? (
          <ContinueReadingRow />
        ) : (
          <ContinueWatchingRow mediaType={mediaType} onItemFocus={isTV ? heroFromHistory : undefined} />
        )}

        {/* Moves up into the room the Continue row leaves when its last card is removed */}
        <Animated.View className="gap-6" layout={closeGap}>
          {mediaType !== MediaType.MANGA && (
            <NewFromFavoritesRow
              mediaType={mediaType}
              onItemFocus={isTV ? heroFromCard('New from your favorites') : undefined}
            />
          )}
          {rows.map(({ feed, title }, index) => (
            <MediaCarousel
              key={feed}
              title={title}
              browseTitle={`${title} ${label}`}
              feed={feed}
              mediaType={mediaType}
              isFirstRow={index === 0 && !hasContinueRow}
              onItemFocus={isTV ? heroFromCard(title, feed === 'trending') : undefined}
              skip={!isTV && feed === 'trending' ? TOP_TRENDING : undefined}
            />
          ))}
        </Animated.View>
      </Animated.View>
    </Animated.ScrollView>
  );

  // TV: the focused card's details stay above the rows as they scroll
  return isTV ? (
    <View className="flex-1">
      <HomeHero mediaType={mediaType} />
      {feed}
    </View>
  ) : (
    <ScrollRevealContext value={reveal}>{feed}</ScrollRevealContext>
  );
};

const MediaBrowser = memo(MediaBrowserView);
MediaBrowser.displayName = 'MediaBrowser';

/** NativeTabs mounts every tab at launch, so a tab's content renders the first time it's opened and stays after. */
const LazyTab = ({ children }: { children: ReactNode }) => {
  const focused = useIsFocused();
  const [opened, setOpened] = useState(focused);
  if (focused && !opened) setOpened(true);
  return opened ? <>{children}</> : null;
};

/** A home tab: its media type's rows, built the first time the tab opens */
export const MediaTabScreen = ({ name, mediaType }: { name: string; mediaType: MediaType }) => (
  <PerfProfiler id={`${name} tab`}>
    {/* Phones: the hero runs up under the status bar */}
    <ThemedView testID={`${name}-screen`} useSafeArea={!isTV}>
      <LazyTab>
        <MediaBrowser mediaType={mediaType} />
      </LazyTab>
    </ThemedView>
  </PerfProfiler>
);
