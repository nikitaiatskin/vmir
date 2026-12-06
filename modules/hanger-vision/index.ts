import { requireOptionalNativeModule } from 'expo';

import { fakeHangerVision } from './src/fake';
import type { HangerVisionNative } from './src/types';

export * from './src/types';

/**
 * The native module, or `null` when it is not compiled into the binary
 * (Jest, web, or an outdated development build). Callers must handle `null`.
 * With EXPO_PUBLIC_FAKE_VISION=1 (simulator E2E in CI) a deterministic fake is used.
 * Use the safe wrappers in `src/features/vision.ts` instead of calling this directly.
 */
export const HangerVision: HangerVisionNative | null =
  process.env.EXPO_PUBLIC_FAKE_VISION === '1'
    ? fakeHangerVision
    : requireOptionalNativeModule<HangerVisionNative>('HangerVision');
