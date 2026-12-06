import type { ShareIntent } from 'expo-share-intent';

import { shopFromUrl } from './wish-form';

/** What a share from Safari (or another app) turns into on the "Add to wishlist" screen (US-3.2). */
export type SharedWish = {
  url: string | null;
  title: string | null;
  imagePath: string | null;
};

const URL_RE = /https?:\/\/[^\s<>"']+/i;

/** Removes the shop name and noise from a page title: "Wool coat - Black | COS SK" → "Wool coat - Black". */
export function cleanPageTitle(
  title: string | null | undefined,
  url?: string | null,
): string | null {
  if (!title) return null;
  let t = title.replace(/\s+/g, ' ').trim();
  const shop = url ? shopFromUrl(url).toLowerCase() : '';
  const parts = t.split(/\s[|–—]\s|\s[-:]\s(?=[^-:]*$)/);
  if (parts.length > 1) {
    const last = parts[parts.length - 1]!.toLowerCase();
    if (!shop || last.includes(shop) || last.split(' ').length <= 3) parts.pop();
    t = parts.join(' - ').trim();
  }
  if (shop) t = t.replace(new RegExp(`^${shop}\\s*[|:-]\\s*`, 'i'), '');
  return t ? t.slice(0, 80) : null;
}

export function sharedWishFromIntent(
  intent: Pick<ShareIntent, 'webUrl' | 'text' | 'meta' | 'files'>,
): SharedWish | null {
  const url = intent.webUrl ?? intent.text?.match(URL_RE)?.[0] ?? null;
  const image = intent.files?.find((f) => f.mimeType?.startsWith('image/'))?.path ?? null;
  const rawTitle = typeof intent.meta?.title === 'string' ? intent.meta.title : null;
  if (!url && !image) return null;
  return {
    url,
    title: cleanPageTitle(rawTitle, url),
    imagePath: image ? (image.startsWith('file://') ? image : `file://${image}`) : null,
  };
}
