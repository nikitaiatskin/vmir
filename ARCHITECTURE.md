# ARCHITECTURE — Hanger technical design

This document describes **how** Hanger is built: components, data model, security, native code, build and delivery.
**What** the app does (behaviour, rules, formulas) is in [`SPEC.md`](SPEC.md); how it looks is in [`STYLEGUIDE.md`](STYLEGUIDE.md); how it is verified is in [`TESTING.md`](TESTING.md).
If code and this document disagree, fix one of them in the same PR.

---

## 1. Overview

```
┌──────────────────────────────────────┐        ┌──────────────────────────────────────┐
│  iPhone (Expo development build)     │        │  Supabase                            │
│                                      │  HTTPS │                                      │
│  expo-router screens (TypeScript)    │───────▶│  Auth (anonymous sign-in)            │
│  TanStack Query cache                │        │  Postgres + Row Level Security       │
│  local notifications                 │        │  Storage: item-photos, outfit-images │
│  ┌────────────────────────────────┐  │        └──────────────────────────────────────┘
│  │ Swift module hanger-vision     │  │
│  │  Vision: cutout, pixels, OCR   │  │
│  │  Foundation Models (AI)        │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │ Share extension "Save to Hanger"│ │◀── Safari / any app share sheet
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

Principles:
- **Thin native layer.** Swift only calls Apple frameworks. Every decision (clustering, validation, fallbacks, business rules) is TypeScript, so it can be unit tested on any machine.
- **On-device processing.** Images and AI never leave the phone for processing. Only the original photo and the finished cutout are uploaded. There are no third-party API keys.
- **Security in the database.** The app uses the public anon key + the user's JWT. Row Level Security decides what each user may read and write.
- **No server code.** No Edge Functions, no push server: reminders are local notifications.

---

## 2. Code structure

```
app/                        expo-router routes (screens only, thin)
  index.tsx                 redirects "/" to the wardrobe
  +native-intent.tsx        maps the share-extension URL to "/"
  _layout.tsx               providers, auth gate, ShareBridge, ReminderBridge
  (tabs)/                   native tabs: wardrobe, outfits, wishlist, stats
  add-item.tsx  add-wish.tsx  edit-item/[id].tsx  settings.tsx
src/
  api/                      Supabase queries and mutations as TanStack Query hooks, one file per table
  features/                 pure business logic (SPEC §3): color, match, cooloff, wear-stats, money,
                            items, outfits, share, vision (safe wrappers), process-photo
  components/               UI components; styling only via src/theme tokens
  lib/                      supabase client, auth, images, notifications, settings, photo picker
  theme/                    tokens from STYLEGUIDE.md
  types/                    database types, domain constants
modules/hanger-vision/      local Expo Module (Swift) + TypeScript bindings + fake for E2E
supabase/migrations/        SQL migrations (never edited after merge to main)
supabase/tests/             pgTAP tests (RLS)
__tests__/                  Jest unit and component tests
.maestro/                   simulator E2E tests (smoke/ and flows/)
.github/workflows/ci.yml    CI: checks, database, iOS build + E2E, deploy
```

Dependency rule: `app/` → `src/api`, `src/components`, `src/features` → `src/lib`, `src/types`. `src/features` never imports React Native UI or Supabase, so it stays pure.

---

## 3. Data model (Postgres)

All tables have `id uuid primary key default gen_random_uuid()`, `user_id uuid not null default auth.uid() references auth.users on delete cascade`, `created_at timestamptz default now()`.

### `items` — clothes in the wardrobe
| Column | Type | Notes |
|---|---|---|
| `category` | enum `item_category` | `top`, `bottom`, `dress`, `outerwear`, `shoes`, `bag`, `accessory` |
| `name` | text null | ≤ 80 chars, e.g. "White linen shirt" |
| `brand` | text null | ≤ 60 chars |
| `size` | text null | free text ≤ 20 ("M", "38", "W30 L32") |
| `price_cents` | integer null | ≥ 0 |
| `currency` | char(3) | default `EUR` |
| `purchased_at` | date null | |
| `seasons` | `season[]` | empty = all year |
| `colors` | text[] | hex, max 3 (check constraint) |
| `colors_edited` | boolean | user changed the detected colours → never overwrite them |
| `photo_path` | text | original photo in Storage |
| `cutout_path` | text null | background-removed PNG; null if removal failed |
| `processing_status` | enum | `pending`, `done`, `failed` |
| `status` | enum | `active`, `archived` |
| `source_wish_id` | uuid null → wishes (set null) | set when created from a wishlist item |

### `outfits`
| Column | Type | Notes |
|---|---|---|
| `name` | text | 1–60 chars |
| `tags` | text[] | `work`, `casual`, `party`, `sport` or custom |
| `preview_path` | text null | PNG snapshot of the canvas in `outfit-images` |

### `outfit_items` — placement on the canvas
| Column | Type | Notes |
|---|---|---|
| `outfit_id` | uuid → outfits (cascade) | |
| `item_id` | uuid → items (cascade) | |
| `x`, `y` | real 0–1 | centre, relative to canvas width / height |
| `scale` | real 0.2–3 | |
| `rotation` | real | degrees, normalised to −180…180 |
| `z_index` | integer | layer order |

### `wishes` — wishlist
| Column | Type | Notes |
|---|---|---|
| `category` | `item_category` | needed for the match check |
| `name`, `brand`, `shop` | text null | |
| `url` | text null | must start with http(s):// |
| `price_cents`, `currency` | | |
| `photo_path`, `cutout_path`, `colors`, `processing_status` | | same as items |
| `cooloff_days` | smallint | 7, 14 or 30 |
| `decide_at` | timestamptz | set by trigger: `created_at + cooloff_days` |
| `decision` | enum null | `bought`, `skipped` |
| `decided_at` | timestamptz null | null ⇔ `decision` null (check) |

### `brand_sizes`
| Column | Type | Notes |
|---|---|---|
| `brand` | text | unique per user and category, case-insensitive (two partial unique indexes) |
| `category` | `item_category` null | null = all categories |
| `size` | text | |

### `wears` — wear log
| Column | Type | Notes |
|---|---|---|
| `item_id` | uuid → items (cascade) | |
| `worn_on` | date | unique (`item_id`, `worn_on`) |
| `outfit_id` | uuid null → outfits (set null) | set when logged through an outfit |

### Security
- Every table: RLS enabled and four policies (`select`, `insert`, `update`, `delete`) with `user_id = auth.uid()`.
- Triggers `outfit_items_owner` and `wears_owner` (security definer) reject rows that reference another user's item or outfit — RLS alone checks only the new row's `user_id`.
- Storage buckets `item-photos` and `outfit-images` are private (10 MB, JPEG/PNG); object paths start with `{user_id}/` and the policies check `(storage.foldername(name))[1] = auth.uid()::text`. The app reads images through 1-hour signed URLs.
- `delete_my_data()` (security invoker) deletes all of the caller's rows; the app deletes the caller's files first.
- Tests: `supabase/tests/rls_test.sql` (12 pgTAP assertions, two users).

---

## 4. On-device processing: module `hanger-vision`

Local Expo Module in Swift (`modules/hanger-vision/ios`). Minimum iOS **17** (Vision subject lifting). Apple Intelligence: **iOS 26+**, Foundation Models weak-linked so the app runs on iOS 17–25.

### 4.1 Native API
```ts
aiAvailability(): Promise<'available' | 'notSupported' | 'turnedOff' | 'notReady'>
cutout(uri): Promise<string>                 // file URI of a cropped PNG with transparency
samplePixels(uri, size): Promise<number[]>   // [r,g,b,…] of opaque pixels, size×size downscale
classify(uri): Promise<string[]>             // VNClassifyImageRequest labels (confidence ≥ 0.1), best first
recognizeText(uri): Promise<string[]>        // VNRecognizeTextRequest (accurate) lines, top to bottom
tagItem(labels, colorNames): Promise<…>      // Foundation Models, throws AI_UNAVAILABLE
readScreenshot(lines): Promise<…>            // Foundation Models, throws AI_UNAVAILABLE
```
- Loaded with `requireOptionalNativeModule`: in Jest, on web or in an outdated build it is `null`, and every wrapper falls back.
- `EXPO_PUBLIC_FAKE_VISION=1` swaps in `src/fake.ts`, a deterministic implementation used by simulator E2E tests (CI machines have no Apple Intelligence).
- Safe wrappers in `src/features/vision.ts` never throw into the UI; AI calls time out after 10 s.

### 4.2 Add-item pipeline (on the phone, before upload)
1. Resize (max 1600 px, JPEG 0.8) with `expo-image-manipulator`.
2. `cutout()` → `VNGenerateForegroundInstanceMaskRequest`, all instances, cropped to their extent. No subject → keep the original, `processing_status = 'failed'` (retry later from the item detail).
3. `samplePixels(64)` → `dominantColors()` in TypeScript (SPEC §3.6).
4. If `aiAvailability() === 'available'` → `classify()` + `tagItem()`; the result is validated with zod and pre-fills only untouched fields.
5. Save → upload original + cutout to `item-photos/{user_id}/…`, insert the `items` row.

### 4.3 Foundation Models
- Guided generation into `@Generable` types (`ItemSuggestion`, `WishSuggestion` with `CategoryValue` / `SeasonValue` enums) — output always matches the schema.
- Input is text (Vision labels + colour names, or OCR lines), which works on iOS 26 and 27. Passing the image itself (iOS 27 multimodal prompts) is a planned improvement.
- One `LanguageModelSession` per request with fixed instructions ("Describe only what the labels support. Never guess a brand or a size.").

---

## 5. Share extension (US-3.2)

Implemented with `expo-share-intent` (config plugin + native module):
1. Prebuild adds the extension target **SavetoHanger** (display name "Save to Hanger") with activation rules: 1 web URL, 1 web page (gives the page title), text, 1 image. App group `group.com.nikitaiatskin.hanger` is shared by app and extension.
2. The extension stores the shared data in the app group and opens `hanger://dataUrl=hangerShareKey`.
3. `app/+native-intent.tsx` maps that URL to `/` (it is not a screen).
4. `ShareBridge` in `app/_layout.tsx` reads the share with `useShareIntentContext()`, converts it with `sharedWishFromIntent()` (`src/features/share.ts`) and opens `/add-wish?url=…&title=…&image=…`.
5. `add-wish` pre-fills link, shop (from the domain) and name (cleaned page title); a shared image goes through the same cutout + colour pipeline as a picked photo.

Signing: the app group must be enabled for both targets in the Apple developer account (automatic signing in Xcode does this).

---

## 6. Notifications

- Local notifications (`expo-notifications`), scheduled with a `DATE` trigger at the reminder time (SPEC §3.3).
- Notification IDs are stored in AsyncStorage by wish id, so a reminder can be cancelled when the wish is decided or deleted.
- `ReminderBridge` (root layout) re-syncs reminders when the wish list loads (new device, reinstall) and opens the wish when a notification is tapped (`useLastNotificationResponse`).

---

## 7. Data access and caching

- TanStack Query: one hook per query/mutation in `src/api`; mutations invalidate the affected keys. `staleTime` 30 s.
- Images: signed URLs are fetched in batches per screen (`useSignedUrls`); `expo-image` uses the storage path as `cacheKey`, so the disk cache survives token changes.
- Anonymous session persisted in AsyncStorage; auto-refresh only while the app is in the foreground.
- Device preferences (default cool-off) in AsyncStorage (`src/lib/settings.ts`).

---

## 8. Build, CI and delivery

| What | How |
|---|---|
| Local development | `npx expo run:ios --device` (Mac + Xcode 26), then `npm start` |
| Cloud build | `eas build --profile development --platform ios` (no Mac needed) |
| JS-only updates | EAS Update, channel `main` |
| CI `checks` (Ubuntu) | lint, typecheck, Jest |
| CI `database` (Ubuntu) | local Supabase, migrations, pgTAP RLS tests |
| CI `ios` (macOS 26, Xcode 26) | prebuild → `xcodebuild` Release for the simulator (compiles the Swift module and the share extension) → install on a simulator → Maestro smoke test → Maestro flows if a test backend is configured |
| CI `deploy` (main only) | `supabase db push`, `eas update` when secrets are set |

Compiler and E2E failures are written as GitHub annotations, which are readable through the public check-runs API — an agent without a Mac can push, wait for the `ios` job and read exactly what failed (see `CLAUDE.md` → Verification loop).

---

## 9. Platform dependencies and how they are handled

| Dependency | Risk | Mitigation |
|---|---|---|
| Mac + Xcode to build | Developers or agents on Linux/Windows cannot build the native app | CI `ios` job on GitHub's macOS runners builds every push; EAS Build for installable builds |
| iPhone to run | Simulator lacks a camera and Apple Intelligence | Simulator E2E with the fake vision module; device-only checks are listed explicitly in TESTING.md |
| Apple Intelligence (iPhone 15 Pro+, iOS 26+, user opt-in, EU language support) | Most users may not have it | AI is an accelerator only: every AI field is editable and has a manual path (AC-1.9); background removal and colours work without AI |
| Vision subject lifting (iOS 17+) | Unsupported on some simulators/devices or fails on busy photos | Fallback to the original photo + "Retry background removal" |
| App group signing for the share extension | Free Apple IDs may not allow app groups | Paste link and `hanger://add-wish?url=` keep working without the extension |
