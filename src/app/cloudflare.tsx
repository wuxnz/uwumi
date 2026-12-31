import React, { useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedView } from '@/components/ui/ui-primitives';
import { Button } from '@/components/ui/Button';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { useCloudflareStore } from '@/features/watch/stores/useCloudflareStore';

/**
 * A visible WebView for the viewer to pass a Cloudflare "Just a moment" check themselves — the only reliable way
 * past it, since the hidden WebView and any automated browser are refused. Android shares one cookie jar across
 * every WebView, so once the check passes here the cf_clearance cookie is there for the provider's next request;
 * `useCloudflareStore.retry` re-fetches the stream. Opened from the watch screen with the source's host and the
 * User-Agent the provider uses, so the clearance is bound to the same User-Agent the player will send.
 */
const CHALLENGE_TITLE = /just a moment|attention required|checking your browser|verifying/i;

export default function CloudflareCheck() {
  const { url, ua } = useLocalSearchParams<{ url?: string; ua?: string }>();
  const { accent } = useCurrentTheme();
  const insets = useSafeAreaInsets();
  const [cleared, setCleared] = useState(false);
  const [loading, setLoading] = useState(true);
  const done = useRef(false);
  const sawChallenge = useRef(false);

  const finish = (runRetry: boolean) => {
    if (done.current) return;
    done.current = true;
    const retry = useCloudflareStore.getState().retry;
    useCloudflareStore.getState().setRetry(null);
    if (runRetry) retry?.();
    router.back();
  };

  // The check passes when the page stops being the challenge: let the viewer confirm, and enable "Done" once clear.
  // Only after a challenge has actually shown, so the first redirect hop to the real URL can't light "Done" early;
  // a cleared page may be a direct file with no title (OpenDir serves mp4/mkv once past the proxy's check).
  const onNav = (nav: WebViewNavigation) => {
    setLoading(nav.loading);
    if (nav.title && CHALLENGE_TITLE.test(nav.title)) {
      sawChallenge.current = true;
      return;
    }
    if (!nav.loading && sawChallenge.current) setCleared(true);
  };

  if (!url) {
    return (
      <ThemedView useSafeArea>
        <Text className="m-6 font-urbanist text-foreground">No page to check.</Text>
      </ThemedView>
    );
  }

  return (
    <ThemedView testID="cloudflare-screen" useStatusBar={false}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingTop: insets.top + 8 }} className="gap-1 px-4 pb-3">
        <View className="flex-row items-center justify-between">
          <Text className="flex-1 font-urbanist-bold text-lg text-foreground">Cloudflare check</Text>
          <Button
            testID="cloudflare-done"
            size="sm"
            variant={cleared ? 'primary' : 'ghost'}
            onPress={() => finish(true)}>
            <Button.Label className="font-urbanist">Done</Button.Label>
          </Button>
        </View>
        <Text className="font-urbanist text-[13px] text-muted">
          {cleared
            ? 'Looks clear — tap Done to continue.'
            : 'Complete the check below so the app can reach this source, then tap Done.'}
        </Text>
      </View>
      <View className="flex-1">
        <WebView
          testID="cloudflare-webview"
          source={{ uri: url }}
          userAgent={ua || undefined}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          onNavigationStateChange={onNav}
          onLoadEnd={() => setLoading(false)}
          style={{ flex: 1, backgroundColor: 'transparent' }}
        />
        {loading && (
          <View className="absolute inset-x-0 top-2 items-center">
            <ActivityIndicator size="small" color={accent} />
          </View>
        )}
      </View>
    </ThemedView>
  );
}
