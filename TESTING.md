# TESTING — how Hanger is verified

Hanger depends on a Mac (Xcode), an iPhone and Apple Intelligence. This document shows **what can be verified where**, so that most of the app is verified automatically — also by an AI agent without a Mac — and only a short, explicit list needs a person with an iPhone.

---

## 1. Verification levels

| Level | Tag in ACs | Tool | Where it runs | Who can run it |
|---|---|---|---|---|
| Static | — | ESLint, TypeScript `strict` | any machine, CI *checks* | anyone, agent |
| Unit / component | `[unit]` | Jest, Testing Library (`__tests__/`) | any machine, CI *checks* | anyone, agent |
| Database | `[db]` | pgTAP (`supabase/tests/`) | CI *database* (local Supabase in Docker); locally with `supabase test db` | anyone with Docker; agent via CI |
| iOS build | `[build]` | `expo prebuild` + `xcodebuild` (Swift module, share extension, JS bundle) | CI *ios* on `macos-26`, Xcode 26 | agent via CI, developer with a Mac |
| Simulator E2E | `[e2e]` | Maestro (`.maestro/`) on the iOS simulator, fake vision | CI *ios*: `smoke/` always, `flows/` with a test backend | agent via CI |
| Device | `[device]` | manual checklist (§4) | real iPhone, development build | a person |

### What the agent can do without a Mac
1. Run lint, typecheck and Jest locally.
2. Run migrations and pgTAP tests on Postgres (or rely on CI *database*).
3. Push a branch → CI *ios* builds the native app in Xcode and runs the simulator tests.
4. Read the result through the public GitHub API (no login needed for a public repo):
   ```bash
   # latest runs for a branch
   curl -s "https://api.github.com/repos/nikitaiatskin/vmir/actions/runs?branch=mvp&per_page=1"
   # jobs and steps of a run
   curl -s "https://api.github.com/repos/nikitaiatskin/vmir/actions/runs/<run_id>/jobs"
   # compiler / E2E errors of a job (published as annotations by the workflow)
   curl -s "https://api.github.com/repos/nikitaiatskin/vmir/check-runs/<job_id>/annotations"
   ```
5. Fix, push again, repeat. Unauthenticated API calls are limited to 60 per hour, so poll every few minutes, not every few seconds.

What stays with a person: camera, real Vision results on real photos, Apple Intelligence quality, notifications at the real time, gestures feel, share sheet in Safari, performance on hardware.

---

## 2. Test inventory

| File | Level | Covers |
|---|---|---|
| `__tests__/theme.test.ts` | unit | contrast AA in light and dark mode (SPEC §5) |
| `__tests__/color.test.ts` | unit | CIEDE2000, neutrals, compatibility, dominant colours (AC-1.5.1) |
| `__tests__/money.test.ts` | unit | price parsing and formatting, price in OCR text (AC-1.4.2, AC-3.6.1) |
| `__tests__/items.test.ts` | unit | form validation, filters, titles, brand sizes, applySuggestion, colorsAfterReprocess (AC-1.4.x, 1.5.2, 1.6.x, 1.8.1–2, 3.5.1) |
| `__tests__/vision.test.ts` | unit | AI availability, validation, timeouts, screenshot reading, fake module (AC-1.8.x, 1.9.1, 3.6.x) |
| `__tests__/vision-missing.test.ts` | unit | everything works without the native module (AC-1.9.2) |
| `__tests__/outfits.test.ts` | unit | placement, clamping, layers, tags, outfits with an item (AC-2.1.2, 2.2.2–3, 2.3.3, 2.5.1) |
| `__tests__/wishlist.test.ts` | unit | match check, cool-off, reminder time, money saved (AC-3.3.x, 3.4.x, 4.2.1, 4.4.1) |
| `__tests__/wish-form.test.ts` | unit | wish validation, shop from link (AC-3.1.2) |
| `__tests__/share.test.ts` | unit | Safari share parsing, title cleaning (AC-3.2.3) |
| `__tests__/wear-stats.test.ts` | unit | cost per wear, stats, calendar (AC-1.7.2, 5.2.1, 5.3.1, 5.4.1) |
| `__tests__/components.test.tsx` | component | item form, suggestion badge, empty state, filter chips (AC-1.4.1, 1.6.1, 1.8.1) |
| `supabase/tests/rls_test.sql` | db | two-user isolation, ownership triggers, decide_at, one wear per day (AC-0.2.3, 4.1.2, 5.1.1) |
| `supabase/tests/constraints_test.sql` | db | unique brand sizes, cascade on item delete (AC-3.5.2, 1.7.3) |
| `.maestro/smoke/launch.yaml` | e2e | app builds, launches, shows wardrobe or connection error (AC-0.1.2) |
| `.maestro/flows/wishlist-link.yaml` | e2e | anonymous sign-in, add wish by link, countdown (AC-0.1.1, 3.1.1, 4.1.1) |
| `.maestro/flows/navigation.yaml` | e2e | empty states on all tabs, settings, AI status (AC-2.4.1, 5.4.2) |
| CI *ios* build step | build | Swift module and share extension compile (AC-0.3.1, 3.2.1) |

Run everything that does not need a Mac:
```bash
npm run lint && npm run typecheck && npm test
npx supabase start && npx supabase test db     # needs Docker
```

---

## 3. CI setup for full E2E flows

`smoke/` needs nothing. `flows/` need a Supabase project just for tests:
1. Create a free Supabase project "hanger-e2e", enable **Anonymous sign-ins**, run `npx supabase db push` against it.
2. Add repository secrets `E2E_SUPABASE_URL` and `E2E_SUPABASE_ANON_KEY`.
3. The next push runs `.maestro/flows/*` on the simulator. Each run uses a fresh anonymous user (`clearState: true`), so tests do not see each other's data.

---

## 4. Device checklist (`[device]` ACs)

Run on a development build (`npx expo run:ios --device`) on **two iPhones**: one with Apple Intelligence (iPhone 15 Pro or newer, iOS 26+, Apple Intelligence on) and one without (or with it turned off). Record the date, device and result.

| AC | Check | AI phone | No-AI phone |
|---|---|---|---|
| 0.2.1 | Force-quit and reopen: same items | ☐ | ☐ |
| 0.2.2 | Airplane mode → Save item → error, values kept → online → Save works | ☐ | ☐ |
| 1.1.1 | Take photo → form with preview | ☐ | ☐ |
| 1.1.2 | Deny camera → "Camera access needed"; library works | ☐ | ☐ |
| 1.2.1 | Pick 5 photos → "Item 1 of 5", Save/Skip moves on, closes after last | ☐ | ☐ |
| 1.2.2 | Picker stops at 20 photos | ☐ | ☐ |
| 1.3.1 | Shirt on a plain background → cutout within 5 s | ☐ | ☐ |
| 1.3.3 | Item with failed cutout → Retry background removal | ☐ | ☐ |
| 1.6.4 | 300 items → smooth scrolling | ☐ | ☐ |
| 1.7.1 | Edit name → grid and detail updated | ☐ | ☐ |
| 1.8.4 | 10 photos (2 tops, 2 bottoms, 2 shoes, dress, coat, bag, scarf) → ≥ 8 correct categories | ☐ | n/a |
| 1.9 | No-AI phone: no "Suggested" badges, form works by hand | n/a | ☐ |
| 2.1.1 | Tap drawer item → on canvas, selected | ☐ | ☐ |
| 2.2.1 | Drag, pinch, rotate together; stays inside; smooth | ☐ | ☐ |
| 2.3.1 | Empty canvas → Save disabled; no name → message | ☐ | ☐ |
| 2.3.2 | Save → preview without outline; reopen → same layout | ☐ | ☐ |
| 2.4.2 | Tag chip filters the gallery | ☐ | ☐ |
| 3.2.2 | Safari product page → Share → Save to Hanger → link, shop, title filled | ☐ | ☐ |
| 3.2.4 | Photos → Share image → Save to Hanger → cutout + colours | ☐ | ☐ |
| 4.1.3 | Waiting wish: Bought/Skip only after "Decide early?" | ☐ | ☐ |
| 4.2.2 | Reminder fires (7-day wish; set the phone date forward) → tap opens the wish | ☐ | ☐ |
| 4.2.3 | Decide before the reminder → no reminder | ☐ | ☐ |
| 4.3.1 | Bought → item in wardrobe with same data, today's date | ☐ | ☐ |
| 4.3.2 | Bought without photo → "Add a photo first" | ☐ | ☐ |
| 4.4.2 | Skip → "Nice! You saved …", header shows total | ☐ | ☐ |
| 5.1.2 | Outfit Worn today → each item +1; tap again undoes | ☐ | ☐ |
| 5.3.2 | Calendar day → list → Remove these wears | ☐ | ☐ |
| NFR | VoiceOver reads every button; largest text size still usable; dark mode readable | ☐ | ☐ |

A release is ready when every box for its stories is ticked or an issue is filed for it.
