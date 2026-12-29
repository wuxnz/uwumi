import React, { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSearchRouteParams } from '@/utils/routes';
import type { SearchFilters } from '@/api/mediaQueries';
import { SearchField } from '@/components/ui/heroui';
import { Button } from '@/components/ui/Button';
import { LinearGradient } from '@/components/ui/LinearGradient';
import { IoniconsIcon } from '@/components/ui/Icons';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { HUXStack, HUYStack, RippleButton, ThemedView } from '@/components/ui/ui-primitives';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { hexToRGB } from '@/utils/format';
import { MediaCarousel } from '@/components/media/MediaCarousel';
import { SearchFilterBar } from '@/features/search/components/SearchFilterBar';
import { SearchResults } from '@/features/search/components/SearchResults';
import { mediaTypeLabel } from '@/utils/media';
import { isTV } from '@/utils/tv';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useRecentSearchesStore } from '@/stores/useRecentSearchesStore';
import type { MediaType } from '@/constants/types';

const DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 2;
const NO_FILTERS: SearchFilters = {};

const NO_RECENT: string[] = [];

/** The media type's recent searches, most recent first; nothing when there are none */
const RecentSearches = ({ mediaType, onPick }: { mediaType: MediaType; onPick: (query: string) => void }) => {
  const recent = useRecentSearchesStore((state) => state.recent[mediaType] ?? NO_RECENT);
  const removeRecentSearch = useRecentSearchesStore((state) => state.removeRecentSearch);
  const clearRecentSearches = useRecentSearchesStore((state) => state.clearRecentSearches);
  const theme = useCurrentTheme();
  const label = mediaTypeLabel(mediaType);
  if (recent.length === 0) return null;

  return (
    <View testID="recent-searches" className="gap-2 px-4">
      <HUXStack className="items-center justify-between">
        <HUXStack className="items-center gap-1.5">
          <IoniconsIcon name="time-outline" size={17} color={theme.foreground} />
          <Text className="font-urbanist-semibold text-[17px] text-foreground">Recent searches</Text>
        </HUXStack>
        <Button testID="search-clear-recent" variant="ghost" size="sm" onPress={() => clearRecentSearches(mediaType)}>
          <Button.Label className="font-urbanist-medium text-[13px] text-subtle">Clear all</Button.Label>
        </Button>
      </HUXStack>
      {/* The redesign's list: a graphite card per search */}
      {recent.map((item) => (
        <RippleButton
          key={item}
          testID="recent-search"
          accessibilityLabel={item}
          onPress={() => onPick(item)}
          className="flex-row items-center gap-3 rounded-2xl bg-surface p-2.5 pr-1">
          <View className="size-11 items-center justify-center rounded-xl bg-default">
            <IoniconsIcon name="search-outline" size={18} color={theme.muted} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-urbanist-medium text-[11px] text-subtle">{label}</Text>
            <Text className="font-urbanist-semibold text-[15px] text-foreground" numberOfLines={1}>
              {item}
            </Text>
          </View>
          <RippleButton
            testID="recent-search-action"
            accessibilityLabel={`Remove ${item} from recent searches`}
            onPress={() => removeRecentSearch(mediaType, item)}
            className="size-10 items-center justify-center rounded-full p-0">
            <IoniconsIcon name="close" size={18} color={theme.subtle} />
          </RippleButton>
        </RippleButton>
      ))}
    </View>
  );
};

const Search = () => {
  const router = useRouter();
  const { mediaType, query: initialQuery = '' } = useSearchRouteParams();
  const label = mediaTypeLabel(mediaType).toLowerCase();
  const theme = useCurrentTheme();

  const [query, setQuery] = useState(initialQuery);
  // Set by submit or by picking a recent search, so results load without waiting for the debounce
  const [submitted, setSubmitted] = useState<string | null>(initialQuery || null);
  const [filters, setFilters] = useState(NO_FILTERS);
  const debounced = useDebouncedValue(query.trim(), DEBOUNCE_MS);
  const trimmed = query.trim();
  const liveQuery = !trimmed ? '' : (submitted ?? (debounced.length >= MIN_QUERY_LENGTH ? debounced : ''));

  const addRecentSearch = useRecentSearchesStore((state) => state.addRecentSearch);
  const hasRecent = useRecentSearchesStore((state) => !!state.recent[mediaType]?.length);

  const handleChange = useCallback((text: string) => {
    setQuery(text);
    setSubmitted(null);
  }, []);

  const runSearch = useCallback(
    (text: string) => {
      const value = text.trim();
      if (!value) return;
      setQuery(value);
      setSubmitted(value);
      addRecentSearch(mediaType, value);
    },
    [addRecentSearch, mediaType],
  );

  const recent = <RecentSearches mediaType={mediaType} onPick={runSearch} />;

  return (
    <ThemedView testID="search-screen">
      {/* The redesign's soft light behind the field and the heading */}
      <LinearGradient
        pointerEvents="none"
        colors={[hexToRGB(theme.foreground, 0.07), hexToRGB(theme.foreground, 0)]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }}
      />
      <OfflineBanner />
      <HUXStack className="items-center gap-1 py-2 pl-4 pr-1">
        <SearchField value={query} onChange={handleChange} className="flex-1">
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input
              testID="search-input"
              // The redesign's field: graphite and flat, with no ring while typing
              variant="secondary"
              className="h-12 rounded-2xl bg-default android:focus:border-transparent ios:focus:outline-transparent"
              autoFocus={!initialQuery}
              hasTVPreferredFocus={isTV}
              placeholder={`Search ${label}`}
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={() => runSearch(query)}
            />
            <SearchField.ClearButton testID="search-clear" />
          </SearchField.Group>
        </SearchField>
        {/* TV leaves with Back */}
        {!isTV && (
          <Button testID="search-cancel" variant="ghost" size="sm" onPress={() => router.back()}>
            <Button.Label className="font-urbanist-medium text-foreground">Cancel</Button.Label>
          </Button>
        )}
      </HUXStack>

      {liveQuery ? (
        <View testID="search-list" className="flex-1">
          <SearchFilterBar mediaType={mediaType} filters={filters} onChange={setFilters} />
          <SearchResults
            mediaType={mediaType}
            query={liveQuery}
            filters={filters}
            onOpen={() => addRecentSearch(mediaType, liveQuery)}
            onClearFilters={() => setFilters(NO_FILTERS)}
            offlineExtra={recent}
          />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerClassName="pb-32 gap-6">
          <HUYStack
            testID={hasRecent ? 'search-heading' : 'search-hint'}
            className={`items-center gap-2 px-8 ${hasRecent ? 'pt-8' : 'pt-20'}`}>
            <Text className="text-center font-urbanist-semibold text-[30px] leading-[36px] text-foreground">
              What are you{'\n'}looking for?
            </Text>
            <Text className="text-center font-urbanist-medium text-[13px] leading-[18px] text-subtle">
              Find your favorite {label} by its title
            </Text>
          </HUYStack>
          {recent}
          {/* Phones: something to start from, the tab's Trending row */}
          {!isTV && <MediaCarousel title="Trending now" mediaType={mediaType} feed="trending" />}
        </ScrollView>
      )}
    </ThemedView>
  );
};

export default Search;
