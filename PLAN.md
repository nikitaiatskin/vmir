# PLAN — how Hanger is built, step by step

Eleven steps, each one a branch, a PR and a commit `Step N: …` (see `CLAUDE.md`).
Every step lists: **goal**, **stories**, **tasks**, **files**, **definition of done**, **how it is verified**, **depends on** and **risks**.
Acceptance criteria (AC-x.y.z) are in [`project.md`](project.md) §6, behaviour in [`SPEC.md`](SPEC.md), technical design in [`ARCHITECTURE.md`](ARCHITECTURE.md).

**Definition of done for every step** (in addition to the step's own list):
1. `npm run lint`, `npm run typecheck`, `npm test` pass locally.
2. CI is green: *checks*, *database* and *ios* (Xcode build + simulator smoke test).
3. Every AC of the step's stories that is tagged `[unit]`, `[db]`, `[build]` or `[e2e]` has a test that passes; `[device]` ACs are in the PR's manual checklist.
4. `SPEC.md` / `ARCHITECTURE.md` updated if behaviour or design changed.

Verification levels: **A** = agent or developer on any machine (Linux is enough) · **CI** = GitHub Actions incl. macOS · **D** = person with an iPhone.

Status: ✅ done on branch `mvp` · ⏳ device checks pending.

---

## Step 1 — Project setup, anonymous sign-in, CI ✅
**Goal:** an empty app that starts on an iPhone, signs in silently and is checked on every push.
**Stories:** US-0.1, US-0.3

**Tasks**
1. Create the Expo SDK 58 TypeScript project; add expo-router with native tabs (Wardrobe, Outfits, Wishlist, Stats) and an index route redirecting to Wardrobe.
2. Configure `app.json`: name, bundle id `com.nikitaiatskin.hanger`, scheme `hanger`, iOS 17 deployment target, permission texts; `eas.json` with a development profile.
3. Theme tokens from STYLEGUIDE §2–4 and UI primitives (`T`, `Button`, `Screen`, `EmptyState`, `ErrorState`, `Chips`).
4. Supabase client with AsyncStorage session; `AuthProvider` that signs in anonymously on first launch and shows a retryable error.
5. ESLint, Prettier, Jest (`jest-expo`), Testing Library.
6. GitHub Actions: *checks* job.

**Files:** `app/_layout.tsx`, `app/index.tsx`, `app/(tabs)/**/_layout.tsx`, `src/theme`, `src/components/ui.tsx`, `src/lib/{supabase,auth}.ts*`, `.github/workflows/ci.yml`, config files.
**Done when:** the app shows four tabs with placeholders; killing and reopening keeps the same anonymous user; contrast test passes.
**Verified by:** A — lint, types, `theme.test.ts` (contrast AA) · CI — Xcode build, smoke test (AC-0.1.2) · D — AC-0.2.1.
**Depends on:** —
**Risks:** Expo SDK API changes (mitigation: read installed type definitions, typecheck everything).

## Step 2 — Database schema, RLS, storage ✅
**Goal:** all tables, so that every later step only adds UI; each user sees only their own data.
**Stories:** US-0.2 (AC-0.2.3), data side of all epics

**Tasks**
1. Migration with enums and the six tables (ARCHITECTURE §3), check constraints (lengths, ranges, max 3 colours, decision ⇔ decided_at).
2. Trigger `set_wish_decide_at` (decide_at = created_at + cooloff_days).
3. RLS: four policies per table; ownership triggers for `outfit_items` and `wears`.
4. Private storage buckets with `{user_id}/` policies; `delete_my_data()`.
5. pgTAP tests: two-user isolation, decide_at, one wear per day; constraints test (brand sizes unique, cascade on item delete).
6. TypeScript database types; CI *database* job.

**Files:** `supabase/migrations/*.sql`, `supabase/tests/*.sql`, `supabase/config.jsonc`, `src/types/database.ts`, `src/types/domain.ts`.
**Done when:** `supabase db reset` applies cleanly; all 17 SQL assertions pass.
**Verified by:** A — migration + tests on plain Postgres with an auth shim · CI — `supabase test db`.
**Depends on:** Step 1.
**Risks:** RLS does not check references to other users' rows (mitigation: ownership triggers + tests).

## Step 3 — Add item: photo, upload, form ✅
**Goal:** a user can photograph or pick items and save them with details.
**Stories:** US-1.1, US-1.2, US-1.4

**Tasks**
1. Photo picker helper: camera (1) or library (up to 20), permission alerts.
2. Image resize before upload (1600 px, JPEG 0.8), upload to private storage, signed-URL hook with stable cache keys.
3. Item form: category chips, name, colours, seasons, brand, size, price, purchase date; zod validation with the error texts from SPEC §2.2; price parsing ("49,99", "€ 49", "1 299").
4. Add-item screen with a queue ("Item 2 of 5", Skip), brand-size hint.
5. Items API (TanStack Query hooks).

**Files:** `app/add-item.tsx`, `src/lib/{pick-photos,images}.ts`, `src/components/{form,item-form}.tsx`, `src/features/{items,money}.ts`, `src/api/{items,brand-sizes}.ts`.
**Done when:** AC-1.4.1–1.4.4 pass; 5 photos can be added in one go on a device.
**Verified by:** A — `items.test.ts`, `money.test.ts`, `components.test.tsx` · D — AC-1.1.1, 1.1.2, 1.2.1, 1.2.2.
**Depends on:** Step 2.
**Risks:** large photos slow uploads (mitigation: resize first).

## Step 4 — On-device Vision and Apple Intelligence ✅
**Goal:** background removal, colours and AI suggestions on the phone, with a manual path everywhere.
**Stories:** US-1.3, US-1.5, US-1.8, US-1.9

**Tasks**
1. Local Expo module `hanger-vision` (Swift): `cutout` (Vision subject lifting), `samplePixels`, `classify`, `recognizeText`, `aiAvailability`, `tagItem` and `readScreenshot` (Foundation Models, `@Generable`); weak-link FoundationModels so iOS 17–25 still runs.
2. TypeScript bindings via `requireOptionalNativeModule`; deterministic fake for E2E (`EXPO_PUBLIC_FAKE_VISION=1`).
3. Colour maths in TypeScript: CIEDE2000, k-means dominant colours, neutral/compatible rules, plain colour names.
4. Safe wrappers with 10 s timeout and zod validation; `applySuggestion` (never overwrite touched fields); `colorsAfterReprocess`.
5. Wire into Add item: shimmer, "✨ Suggested" badges, no-subject note; "Retry background removal" on the item detail.

**Files:** `modules/hanger-vision/**`, `src/features/{vision,color,process-photo,items}.ts`, `app/add-item.tsx`, `src/api/items.ts`.
**Done when:** all `[unit]` ACs of US-1.3, 1.5, 1.8, 1.9 pass; the Swift module compiles in CI; on an Apple Intelligence iPhone 8/10 test photos are categorised correctly (AC-1.8.4).
**Verified by:** A — `vision.test.ts`, `vision-missing.test.ts`, `color.test.ts`, `items.test.ts` · CI — Xcode build of the module (AC on compile) · D — AC-1.3.1, 1.3.3, 1.8.4 on two phones (with and without Apple Intelligence).
**Depends on:** Step 3.
**Risks:** Foundation Models API changes between iOS versions; AI unavailable for many users (mitigation: AI is optional, text-only prompts work on iOS 26 and 27); Vision fails on busy backgrounds (mitigation: keep original + retry).

## Step 5 — Wardrobe grid, filters, item detail ✅
**Goal:** browse, find and maintain the wardrobe.
**Stories:** US-1.6, US-1.7

**Tasks**
1. Wardrobe grid (3 columns, pull to refresh, empty/error states), FAB with Take photo / Choose from library.
2. Filters: category, colour (by plain colour name), season (empty seasons = all year).
3. Item detail with facts and colour names; edit screen; archive / restore; delete with confirmation.

**Files:** `app/(tabs)/wardrobe/*`, `app/edit-item/[id].tsx`, `src/components/{fab,item-image}.tsx`.
**Done when:** AC-1.6.1–1.6.3, 1.7.2, 1.7.3 pass.
**Verified by:** A — `items.test.ts` (filters), `components.test.tsx` (chip toggle), `wear-stats.test.ts` (archived in Spent) · CI — `constraints_test.sql` (cascade) · D — AC-1.6.4 (300 items), AC-1.7.1.
**Depends on:** Step 4.
**Risks:** scrolling performance with many images (mitigation: fixed tile size, batched signed URLs, disk cache).

## Step 6 — Outfit canvas and saving ✅
**Goal:** combine items into outfits that look realistic.
**Stories:** US-2.1, US-2.2, US-2.3

**Tasks**
1. Pure canvas logic: `newPlacement`, `clampPlacement`, `moveLayer`, `normalizeZ`, tag normalisation.
2. Canvas component: pan + pinch + rotate simultaneously on the UI thread (Gesture Handler v3 hooks + Reanimated), commit to React state on gesture end; selection outline.
3. Builder screen: drawer with category chips, layer toolbar, save sheet (name, tags), PNG preview via view-shot.
4. Outfits API: save new / replace existing, delete.

**Files:** `app/(tabs)/outfits/builder.tsx`, `src/components/outfit-canvas.tsx`, `src/features/outfits.ts`, `src/api/outfits.ts`.
**Done when:** AC-2.1.2, 2.2.2, 2.2.3, 2.3.3 pass; gestures feel smooth on a device.
**Verified by:** A — `outfits.test.ts` · CI — Xcode build · D — AC-2.1.1, 2.2.1, 2.3.1, 2.3.2.
**Depends on:** Step 5.
**Risks:** gesture conflicts between items (mitigation: each item has its own detector; background tap deselects).

## Step 7 — Outfit gallery and "outfits with this item" ✅
**Goal:** find and reuse outfits.
**Stories:** US-2.4, US-2.5

**Tasks**
1. Gallery (2 columns, tag filter, empty state, FAB), outfit detail (preview, items, edit, delete).
2. `outfitsWithItem` and the "In *n* outfits" row on the item detail.

**Files:** `app/(tabs)/outfits/{index,[outfitId]}.tsx`, `app/(tabs)/wardrobe/[itemId].tsx`.
**Done when:** AC-2.4.1, 2.5.1 pass.
**Verified by:** A — `outfits.test.ts` · CI — E2E `navigation.yaml` (AC-2.4.1) · D — AC-2.4.2.
**Depends on:** Step 6.
**Risks:** —

## Step 8 — Wishlist, Safari sharing, screenshot reading, sizes, match check ✅
**Goal:** park purchases and see how they fit the wardrobe before buying.
**Stories:** US-3.1 – US-3.6

**Tasks**
1. Wish form and validation (`wishToColumns`, `shopFromUrl`), add-wish screen with photo / library / screenshot / paste link.
2. Screenshot reading: OCR + price pattern fallback, AI extraction of brand, name, price, category.
3. Share extension "Save to Hanger" (expo-share-intent): activation rules, app group, `+native-intent.tsx`, `ShareBridge`, `sharedWishFromIntent`, page-title cleaning, shared-image processing; deep link `hanger://add-wish?url=`.
4. Brand sizes in Settings and as hints in both forms.
5. Match check (`matchCheck`: similar, goes with, score) and the Match card on the wish detail.
6. Wishlist list (Decide now / Waiting / History, money saved header).

**Files:** `app/add-wish.tsx`, `app/+native-intent.tsx`, `app/_layout.tsx`, `app/(tabs)/wishlist/*`, `src/features/{wish-form,share,match}.ts`, `src/components/match-card.tsx`, `src/api/{wishes,brand-sizes}.ts`, `app/settings.tsx`.
**Done when:** all `[unit]`, `[db]`, `[build]` and `[e2e]` ACs of Epic 3 pass.
**Verified by:** A — `wish-form`, `share`, `wishlist`, `money`, `vision` tests · CI — Xcode build incl. the extension target (AC-3.2.1), E2E `wishlist-link.yaml` (AC-3.1.1), `constraints_test.sql` (AC-3.5.2) · D — AC-3.2.2, 3.2.4.
**Depends on:** Steps 4 and 5.
**Risks:** app groups need a paid or correctly configured Apple team (mitigation: paste link and deep link work without the extension); page titles differ per shop (mitigation: conservative title cleaning, name stays editable).

## Step 9 — Cool-off reminders and the decision ✅
**Goal:** slow down impulse purchases and reward skipping.
**Stories:** US-4.1 – US-4.4

**Tasks**
1. Pure rules: `daysLeft`, `isDue`, `countdownLabel`, `reminderDate`, `moneySaved`.
2. Local notifications: schedule on save, cancel on decide/delete, re-sync on launch, open the wish on tap.
3. Decision UI: "Decide early?" gate, Skip with saved amount, Bought → wardrobe item (requires photo).
4. Default cool-off in Settings.

**Files:** `src/features/cooloff.ts`, `src/lib/{notifications,settings}.ts`, `src/api/wishes.ts`, `app/(tabs)/wishlist/[wishId].tsx`, `app/_layout.tsx`.
**Done when:** AC-4.1.1, 4.1.2, 4.2.1, 4.4.1 pass.
**Verified by:** A — `wishlist.test.ts` · CI — `rls_test.sql` (decide_at), E2E `wishlist-link.yaml` ("14 days left") · D — AC-4.1.3, 4.2.2, 4.2.3, 4.3.1, 4.3.2, 4.4.2 (use a 7-day wish and change the phone's date, or temporarily edit decide_at).
**Depends on:** Step 8.
**Risks:** iOS limits to 64 scheduled notifications (mitigation: one per open wish; acceptable for the MVP).

## Step 10 — Wears, cost per wear, stats ✅
**Goal:** show what was worth buying.
**Stories:** US-5.1 – US-5.4

**Tasks**
1. Wears API (idempotent upsert per day, remove), Worn today button for items and outfits (with undo).
2. Pure stats: `costPerWear`, `wardrobeStats`, `monthGrid`, `wearsByDay`.
3. Item detail: wear count, cost per wear, last worn. Stats tab: tiles, most / never worn, calendar with removal.

**Files:** `src/api/wears.ts`, `src/components/worn-today.tsx`, `src/features/wear-stats.ts`, `app/(tabs)/stats/index.tsx`, `app/(tabs)/wardrobe/[itemId].tsx`.
**Done when:** AC-5.1.1, 5.2.1, 5.3.1, 5.4.1, 5.4.2 pass.
**Verified by:** A — `wear-stats.test.ts` · CI — `rls_test.sql` (one wear per day), E2E `navigation.yaml` (AC-5.4.2) · D — AC-5.1.2, 5.3.2.
**Depends on:** Steps 5 and 7.
**Risks:** time zones (mitigation: wears use the local calendar date).

## Step 11 — iOS build + E2E in CI, polish, device test round ✅ / ⏳
**Goal:** prove the whole app builds and runs on iOS without a local Mac, and close the gap to the device.
**Stories:** US-0.3 (AC-0.3.1, 0.3.2), non-functional requirements (SPEC §5)

**Tasks**
1. CI *ios* job on `macos-26`: prebuild, `xcodebuild` Release for the simulator, install on a simulator, Maestro smoke test; Maestro flows when `E2E_SUPABASE_URL` / `E2E_SUPABASE_ANON_KEY` secrets point to a test project.
2. Publish compiler and E2E errors as annotations (readable through the public API).
3. Test IDs for E2E; fake vision mode.
4. Docs in sync: SPEC (behaviour), ARCHITECTURE (design), STYLEGUIDE (look), TESTING (verification), PLAN (this file).
5. Device test round with the checklist in TESTING.md on an iPhone with Apple Intelligence and one without.

**Done when:** CI green including *ios*; every `[device]` AC checked and ticked in TESTING.md.
**Verified by:** CI · D.
**Depends on:** Steps 1–10.
**Risks:** macOS runner minutes and flakiness (mitigation: one Release build per push, retries in Maestro); device round needs a person with an iPhone — it is the only step an agent cannot finish alone.
