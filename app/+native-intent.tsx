import { getShareExtensionKey } from 'expo-share-intent';

/**
 * The share extension opens the app with `hanger://dataUrl=<key>`, which is not a screen.
 * Send it to the home route; ShareBridge in the root layout then opens "Add to wishlist".
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) return '/';
    return path;
  } catch {
    return '/';
  }
}
