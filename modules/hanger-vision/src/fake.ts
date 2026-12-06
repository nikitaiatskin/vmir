import type { HangerVisionNative } from './types';

/**
 * Deterministic stand-in for the native module, enabled with EXPO_PUBLIC_FAKE_VISION=1.
 * Used by simulator E2E tests in CI (no Apple Intelligence on CI machines) so flows
 * always see the same cutout, colours and suggestions.
 */
const NAVY = [31, 42, 68];

export const fakeHangerVision: HangerVisionNative = {
  aiAvailability: async () => 'available',
  cutout: async (uri) => uri,
  samplePixels: async () => Array.from({ length: 64 }, () => NAVY).flat(),
  classify: async () => ['shirt', 'clothing'],
  recognizeText: async () => ['COS', 'Relaxed wool coat', '€149.00'],
  tagItem: async () => ({
    category: 'top',
    name: 'Navy shirt',
    seasons: ['autumn', 'winter'],
    material: '',
  }),
  readScreenshot: async () => ({
    brand: 'COS',
    name: 'Relaxed wool coat',
    price: '149.00',
    currency: 'EUR',
    category: 'outerwear',
  }),
};
