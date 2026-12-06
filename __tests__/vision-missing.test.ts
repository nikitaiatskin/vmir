// AC-1.9.2: without the native module (Jest, web, outdated build) every wrapper falls back.
jest.mock('hanger-vision', () => ({ HangerVision: null }));

import {
  extractColors,
  getAIAvailability,
  readShopScreenshot,
  removeBackground,
  suggestItem,
} from '@/features/vision';

it('returns empty results instead of throwing', async () => {
  await expect(getAIAvailability()).resolves.toBe('notSupported');
  await expect(removeBackground('file://x.jpg')).resolves.toBeNull();
  await expect(extractColors('file://x.jpg')).resolves.toEqual([]);
  await expect(suggestItem('file://x.jpg', [])).resolves.toBeNull();
  await expect(readShopScreenshot('file://x.jpg')).resolves.toBeNull();
});
