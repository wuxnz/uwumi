import { create } from 'zustand';

/**
 * Hands the watch screen's "try again" to the Cloudflare-check screen: a provider whose stream sits behind a
 * Cloudflare challenge (e.g. OpenDir's file proxy) can't be solved by the hidden WebView, so the user clears it
 * in a visible WebView. All Android WebViews share one cookie jar, so once the challenge passes, the cf_clearance
 * cookie is there for the provider's next `makeGetRequestWithWebView` — which `retry` re-runs.
 */
interface CloudflareState {
  /** Run after the user clears the challenge (re-fetches the stream). Set by the watch screen before it navigates. */
  retry: (() => void) | null;
  setRetry: (retry: (() => void) | null) => void;
}

export const useCloudflareStore = create<CloudflareState>((set) => ({
  retry: null,
  setRetry: (retry) => set({ retry }),
}));
