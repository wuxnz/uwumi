import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MediaStatus } from 'react-native-consumet/core';
import TVFocusWrapper from '@/components/tv/TVFocusWrapper';
import { Image } from '@/components/ui/Image';
import { IoniconsIcon } from '@/components/ui/Icons';
import { HUXStack, HUYStack } from '@/components/ui/ui-primitives';
import { MediaType } from '@/constants/types';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { formatLabel, infoTitle, resultDetails, type MediaItem } from '@/utils/media';
import { innerRadius } from '@/utils/layout';
import { infoHref } from '@/utils/routes';
import { useTitleLanguage } from '@/hooks/useTitleLanguage';
import { isTV } from '@/utils/tv';

export const POSTER_WIDTH = 64;
const POSTER_HEIGHT = 92;
// The redesign's graphite card around each result, and the space between cards
const CARD_RADIUS = 18;
const CARD_INSET = 10;
const CARD_GAP = 8;
export const RESULT_ROW_HEIGHT = POSTER_HEIGHT + CARD_INSET * 2 + CARD_GAP;

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' });

/** "Releasing · E1181 Sun" while it airs, with the next episode when it's scheduled */
const airingLine = (item: MediaItem) => {
  if (item.status !== MediaStatus.ONGOING) return undefined;
  const next = item.nextAiringEpisode as { episode?: number; airingTime?: number } | undefined;
  return next?.episode && next.airingTime
    ? `Releasing · E${next.episode} ${weekday.format(next.airingTime * 1000)}`
    : 'Releasing';
};

interface SearchResultRowProps {
  item: MediaItem;
  mediaType: MediaType;
  onOpen?: () => void;
}

/** A search result: poster, title, what it is and how long, and whether it's airing */
export const SearchResultRow = memo(({ item, mediaType, onOpen }: SearchResultRowProps) => {
  const router = useRouter();
  const theme = useCurrentTheme();
  const title = infoTitle(item, useTitleLanguage()) ?? '';
  const airing = airingLine(item);
  // AniList results carry the cover's main colour, shown while the poster loads
  const tint = typeof item.color === 'string' ? item.color : undefined;

  const format = formatLabel(item.type);
  const details = resultDetails(item, mediaType);

  return (
    <TVFocusWrapper
      testID="search-result"
      focusScale={1}
      focusBorderRadius={CARD_RADIUS}
      onPress={() => {
        onOpen?.();
        router.push(infoHref({ mediaType, id: item.id, type: item.type, image: item.image, title }));
      }}
      style={{ marginHorizontal: 16, marginBottom: CARD_GAP, padding: CARD_INSET, borderRadius: CARD_RADIUS }}
      className="bg-surface">
      {/* The redesign's search card: the poster, its format over the title as the concept's "Show", then the details */}
      <HUXStack className="items-center gap-3.5">
        <View
          className="overflow-hidden bg-default"
          style={{
            width: POSTER_WIDTH,
            height: POSTER_HEIGHT,
            borderRadius: innerRadius(CARD_RADIUS, CARD_INSET),
            backgroundColor: tint,
          }}>
          <Image source={item.image} style={{ width: '100%', height: '100%' }} />
        </View>
        <HUYStack className="min-w-0 flex-1 gap-1">
          {!!format && (
            <Text className="font-urbanist-medium text-[11px] uppercase tracking-[1.5px] text-subtle" numberOfLines={1}>
              {format}
            </Text>
          )}
          <Text className="font-urbanist-semibold text-[15px] leading-[19px] text-foreground" numberOfLines={2}>
            {title}
          </Text>
          {!!details && (
            <Text className="font-urbanist text-[13px] text-muted" numberOfLines={1}>
              {details}
            </Text>
          )}
          {!!airing && (
            <HUXStack className="items-center gap-1.5">
              <View className="size-1.5 rounded-full" style={{ backgroundColor: theme.success }} />
              <Text className="font-urbanist-medium text-[12px] text-foreground" numberOfLines={1}>
                {airing}
              </Text>
            </HUXStack>
          )}
        </HUYStack>
        {!isTV && <IoniconsIcon name="chevron-forward" size={18} color={theme.subtle} />}
      </HUXStack>
    </TVFocusWrapper>
  );
});
SearchResultRow.displayName = 'SearchResultRow';
