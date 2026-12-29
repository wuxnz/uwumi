import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import * as Application from 'expo-application';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { CardRow, ROW, rowCardWidth } from '@/components/tv/TVRow';
import { CARD_ASPECT, CARD_CAPTION_HEIGHT, MediaCard, cardKey } from '@/components/media/CardList';
import { Button } from '@/components/ui/Button';
import { IoniconsIcon } from '@/components/ui/Icons';
import { Image } from '@/components/ui/Image';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useScreenTopInset } from '@/hooks/useScreenTopInset';
import { useShownWindowDimensions } from '@/hooks/useShownWindowDimensions';
import { useFavoriteStore } from '@/stores/useFavoriteStore';
import { useWatchProgressStore } from '@/stores/useWatchProgressStore';
import { useDownloadStore } from '@/features/downloads/stores/useDownloadStore';
import { useMediaFeed } from '@/api/mediaQueries';
import { toCardItems } from '@/components/media/CardList';
import { hexToRGB } from '@/utils/format';
import { SETTINGS_SCREENS } from '@/utils/routes';
import { MediaType } from '@/constants/types';
import type { MediaItem } from '@/utils/media';

const LOGO = require('../../../../assets/images/icon.png');
const BANNER_HEIGHT = 230;
const AVATAR = 96;
const AVATAR_RADIUS = 24;
// The redesign's warm name, the one colour on its profile
const NAME_COLOR = '#ff7a45';
const FAVORITES_PER_SCREEN = 2.6;

const Stat = ({ value, label }: { value: number; label: string }) => (
  <View className="flex-1 items-center gap-0.5">
    <Text className="font-urbanist-bold text-[17px] text-foreground">{value}</Text>
    <Text className="font-urbanist-medium text-[12px] text-subtle">{label}</Text>
  </View>
);

/** The redesign's "Favorite Shows": every favorite, newest first, across anime, manga and movies */
const FavoriteShowsRow = ({ favorites }: { favorites: MediaItem[] }) => {
  const router = useRouter();
  const theme = useCurrentTheme();
  const { width } = useShownWindowDimensions();
  const cardWidth = rowCardWidth(width, FAVORITES_PER_SCREEN);
  if (favorites.length === 0) return null;
  return (
    <CardRow<MediaItem>
      testID="more-favorites-row"
      title="Favorite shows"
      action={
        <Button
          testID="more-favorites-see-all"
          variant="ghost"
          size="sm"
          accessibilityLabel="See all favorites"
          onPress={() => router.push(SETTINGS_SCREENS.favorites.href)}>
          <Button.Label className="font-urbanist-medium text-[13px] text-subtle">See all</Button.Label>
          <IoniconsIcon name="chevron-forward" size={12} color={theme.subtle} />
        </Button>
      }
      cardHeight={cardWidth * CARD_ASPECT + CARD_CAPTION_HEIGHT}
      items={favorites.slice(0, ROW.maxItems)}
      keyExtractor={(item) => `${item.mediaType}-${cardKey(item)}`}
      itemStyle={{ width: cardWidth, height: cardWidth * CARD_ASPECT + CARD_CAPTION_HEIGHT }}
      renderItem={(item, index) => (
        <MediaCard
          item={item}
          index={index}
          mediaType={item.mediaType as MediaType}
          animateEntry={false}
          sharedTag={`favorite-${item.id}`}
        />
      )}
    />
  );
};

/**
 * The top of More, as the redesign's profile: a banner from the newest favorite, the app's mark, what you've watched,
 * favorited and downloaded, and your favorites. There are no accounts, so it describes this device's library.
 */
export const LibrarySummary = () => {
  const theme = useCurrentTheme();
  const topInset = useScreenTopInset();
  const allFavorites = useFavoriteStore((state) => state.favorites);
  const favorites = useMemo(() => [...allFavorites].reverse(), [allFavorites]);
  const watched = useWatchProgressStore(
    (state) => Object.values(state.progresses).filter((progress) => progress.isCompleted).length,
  );
  const downloaded = useDownloadStore(
    (state) => Object.values(state.downloads).filter(({ status }) => status === 'completed').length,
  );
  // With no favorites yet, the top of the anime tab's Trending, which the home feed has already loaded
  const trending = useMediaFeed<MediaItem>(MediaType.ANIME, 'trending', { enabled: favorites.length === 0 });
  const fallback = toCardItems(trending.data?.pages[0]?.results)[0];
  const cover = favorites[0] ?? fallback;
  const banner = (cover?.cover as string | undefined) || cover?.image;
  const fade = [hexToRGB(theme.screenBackground, 0), theme.screenBackground] as const;

  return (
    <View testID="more-library" className="gap-6">
      <View>
        <View style={{ height: BANNER_HEIGHT + topInset }} className="overflow-hidden bg-surface">
          {banner ? <Image source={banner} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
          <LinearGradient
            pointerEvents="none"
            colors={fade}
            locations={[0.35, 1]}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
          />
        </View>
        <View className="items-center gap-1" style={{ marginTop: -AVATAR / 2 - 28 }}>
          <View
            className="overflow-hidden border-2 bg-black"
            style={{
              width: AVATAR,
              height: AVATAR,
              borderRadius: AVATAR_RADIUS,
              borderColor: hexToRGB(theme.foreground, 0.16),
            }}>
            <ExpoImage source={LOGO} style={{ width: '100%', height: '100%' }} />
          </View>
          <Text className="mt-2 font-urbanist-bold text-[20px]" style={{ color: NAME_COLOR }}>
            uwumi
          </Text>
          <Text className="font-urbanist-medium text-[12px] text-subtle">
            v{Application.nativeApplicationVersion ?? ''}
          </Text>
        </View>
      </View>
      <View className="flex-row px-6">
        <Stat value={watched} label="Episodes watched" />
        <Stat value={favorites.length} label="Favorites" />
        <Stat value={downloaded} label="Downloads" />
      </View>
      <FavoriteShowsRow favorites={favorites} />
    </View>
  );
};
