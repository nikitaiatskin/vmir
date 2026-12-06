# Hanger — Digital Wardrobe

> An iPhone app that keeps your whole wardrobe in your pocket, so every new purchase is a deliberate one.

---

## 1. What problem am I solving? (one sentence)

People buy clothes that duplicate what they already own or don't go with anything in their closet, because when they shop they can't see their wardrobe in front of them.

---

## 2. Who are my users?

**Primary user: the fashion-conscious shopper (18–35)**
- Buys clothes several times a month, online (Zara, H&M, COS, Zalando, Vinted) and in stores.
- Has a full closet and still feels like they have "nothing to wear".
- Regularly ends up with a third black t-shirt or a jacket that matches nothing.
- Lives on their iPhone and takes photos of everything anyway.

**Secondary user: the mindful / budget shopper**
- Wants to buy less and better, for financial or sustainability reasons.
- Cares whether a 120 € coat was actually worth it.
- Wants something to slow down impulse purchases.

**Personas**

| Persona | Situation | What they need from Hanger |
|---|---|---|
| **Lucia, 24, student** | Scrolls Zalando at night, orders on impulse, returns half of it | A wishlist with a cool-off period and a quick "do I already own this?" check |
| **Martin, 31, office worker** | Wears the same 5 outfits; the rest of the closet is forgotten | A visual wardrobe and outfit builder to rediscover what he owns |
| **Eva, 28, sustainable fashion fan** | Buys second-hand, tracks what she spends | Cost-per-wear statistics and spending overview |

**Users are NOT:** stylists, fashion brands, shops or resellers (see non-goals).

---

## 3. How do I want to solve it? (MVP)

The MVP is a **single-user iPhone app** with five connected features. Every feature answers one question the user asks while shopping or getting dressed.

| # | Feature | Question it answers | What the MVP does |
|---|---|---|---|
| 1 | **Digital wardrobe** | *What do I own?* | Add an item with the camera or from the photo library. The background is removed automatically on the device. **Apple Intelligence pre-fills** the item card (category, colours, season, short name); the user only confirms or corrects it. Brand, size and price are added by hand. Grid view with filters by category, colour and season. |
| 2 | **Outfit builder** | *What can I wear it with?* | Drag items onto a canvas, move, scale and layer them like a collage. Save outfits and browse them in a gallery. |
| 3 | **Wishlist + match check** | *Should I buy this?* | Save an item you are considering (photo, screenshot or link, price, shop). From a **screenshot of a shop page**, the brand, product name and price are read automatically. The app shows similar items you already own (same category and colour) and how many of your items share its colour palette. |
| 4 | **Cool-off timer** | *Do I really still want it?* | Every wishlist item gets a waiting period (7 / 14 / 30 days). A local notification asks "Still want it?" → **Bought** (moves to the wardrobe) or **Skip** (counts as money saved). |
| 5 | **Cost per wear + stats** | *Was it worth it?* | One-tap "Worn today" on items or a whole outfit. Each item shows times worn and cost per wear. The stats screen shows money spent, money saved by skipped wishlist items, most-worn and never-worn items. |

**On-device intelligence (Apple Vision + Apple Intelligence):**
- **Background removal** with the Vision framework (subject lifting, iOS 17+). It is free, private (the photo never leaves the phone for processing) and works on every supported iPhone.
- **Colour palette extraction** from the cut-out pixels, on the device. It powers filters and the match check.
- **Auto-tagging** with the Foundation Models framework (Apple Intelligence, multimodal prompt): photo in → structured result out (`category`, `colors`, `seasons`, `name`). Uses guided generation, so the output always matches our schema.
- **Screenshot reading** for the wishlist: Vision OCR + Foundation Models turn a shop screenshot into brand, name and price.
- **Graceful fallback:** on iPhones without Apple Intelligence (older than iPhone 15 Pro, or with Apple Intelligence turned off) the app still works: background removal and colours work as before, and the fields that would be pre-filled are entered manually. AI is a time-saver, never a requirement.

**Supporting features that make the five work:**
- **Size notes per brand**: e.g. "Zara: M, COS: S, Levi's: W30 L32", shown when adding a wishlist item from that brand.
- **Anonymous account**: no sign-up screen. The user starts immediately and the data is stored in the cloud and survives reinstalling the app.

**Definition of done for the MVP:** a user can photograph 20 items in under 10 minutes, build an outfit, add a wishlist item, get the reminder, mark it as bought, log wears and see cost per wear, all on a real iPhone with the development build. On an Apple Intelligence device, at least 8 of 10 auto-tagged categories are correct without edits.

---

## 4. What will NOT be in the MVP (non-goals), and why

| Non-goal | Why not now |
|---|---|
| **Android and web versions** | The target users are on iPhone. Expo keeps Android possible later, but testing two platforms doubles QA for no MVP value. |
| **AI stylist: outfit recommendations / "style me" / chat** | Apple Intelligence is used only for small, checkable tasks (tagging, reading screenshots). Judging style is subjective, hard to test and easy to get wrong. The value has to be proven first with manual outfits. |
| **Cloud AI models (Claude, Gemini, OpenAI…) or Private Cloud Compute** | On-device models are free, private and enough for tagging. Cloud models add cost, latency and a privacy policy to write. |
| **Social features** (sharing outfits, followers, likes, comments) | Adds moderation, privacy and abuse problems. The core value is personal and works without other people. |
| **Shop integrations, price tracking, affiliate links, in-app buying** | Every shop has a different API or none. Scraping is fragile and legally grey. Pasting a link is enough for the MVP. |
| **Automatic import from e-mail receipts or bank statements** | Requires access to very sensitive data and per-provider parsers. Manual entry is fine for a few items a month. |
| **Weather-based "outfit of the day"** | Needs location permission and a weather API. It is nice to have but does not help with the core shopping problem. |
| **Full user accounts (e-mail / Apple sign-in)** | An anonymous session removes onboarding friction. Linking an account to move data to a new phone comes after the MVP. |
| **Sharing a wardrobe with family / partner** | Needs shared permissions and conflict handling. It is a single-user app first. |
| **Offline-first sync** | Needs a sync engine and conflict resolution. The MVP shows cached images but requires a connection to save changes. |
| **Publishing to the App Store** | Costs a paid developer account and a review process. The MVP is distributed as a development build to test devices (free Apple ID: 7-day signing, or TestFlight later). |

---

## 5. What technologies do I need?

| Area | Technology | Why |
|---|---|---|
| **App framework** | **Expo** (React Native) + **TypeScript**, run as a **development build** (`expo-dev-client`) | One codebase and fast iteration with hot reload. A development build instead of Expo Go is needed because the app contains its own native Swift module. Requires a Mac with **Xcode** (or EAS Build in the cloud). |
| **Native module** | Local **Expo Module in Swift** (`modules/hanger-vision`) | Thin bridge to Apple frameworks: `cutout(photo)`, `dominantColors(image)`, `isAIAvailable()`, `tagItem(image)`, `readScreenshot(image)`. JS only sees typed async functions. |
| **Apple Vision** | `VNGenerateForegroundInstanceMaskRequest` (subject lifting), `VNRecognizeTextRequest` (OCR) | Background removal and text recognition on the device, for free. |
| **Apple Intelligence** | **Foundation Models framework** (`SystemLanguageModel`, guided generation with `@Generable`, image input) | Turns a photo or screenshot into structured item data. On-device, no API key, no cost. Availability is checked at runtime. |
| **Navigation** | **expo-router** (file-based routes in `app/`) | Screens are files, deep links come for free. |
| **Camera & photos** | `expo-image-picker`, `expo-image-manipulator`, `expo-image` | Take or pick photos, resize them before upload, fast cached image rendering. |
| **Outfit canvas** | `react-native-gesture-handler` + `react-native-reanimated`, `react-native-view-shot` | Smooth drag / pinch / rotate at 60 fps. The finished outfit is saved as an image. |
| **Notifications** | `expo-notifications` (local) | Cool-off reminders scheduled on the device, no push server needed. |
| **Backend** | **Supabase**: Postgres, Auth (anonymous sign-in), Storage | Database, file storage and auth in one place. Row Level Security keeps every user's data private. Free tier is enough for the MVP. |
| **Server state** | **TanStack Query** | Caching, loading states and refetching for Supabase calls. |
| **Validation** | **zod** | One schema for forms and API data. |
| **Testing** | **Jest** + **React Native Testing Library**; SQL tests for RLS policies | Business logic (cost per wear, match score, cool-off) is unit tested. Screens get smoke tests. |
| **Code quality** | ESLint, Prettier, `tsc --noEmit` | Same rules for every contributor (human or AI). |
| **CI/CD** | **GitHub Actions** (lint, typecheck, test, apply DB migrations) + **EAS Update** | Every push is checked. EAS Build creates the development build; EAS Update ships JS-only changes to it over the air. |
| **Dev tooling** | **Claude Code** with `CLAUDE.md` project rules | AI pair programmer following the project conventions. |

**Estimated running cost for the MVP:** 0 €. Supabase and Expo free tiers; all image processing and AI run on the phone. Only needs: a Mac with Xcode, an iPhone (iPhone 15 Pro or newer to test Apple Intelligence features).

---

## 6. Initiative, epics, user stories and acceptance criteria

### Initiative
**Help people shop smarter by making their wardrobe visible at the moment of purchase.**
Success metrics for the MVP (measured with test users after one month): at least 1 in 3 wishlist items is skipped after the cool-off period, and at least 50 % of wardrobe items have at least one logged wear.

### How to read the acceptance criteria
Every user story has acceptance criteria (AC) in *Given / When / Then* form. A story is done only when all its ACs pass. The tag says how each AC is verified (details in [`TESTING.md`](TESTING.md)):

| Tag | Verified by | Runs where |
|---|---|---|
| `[unit]` | Jest unit / component test | any machine, every push |
| `[db]` | pgTAP test on the database | CI (Ubuntu), every push |
| `[build]` | iOS build in Xcode | CI (macOS), every push |
| `[e2e]` | Maestro test on the iOS simulator | CI (macOS), every push (`smoke`) or with a test backend (`flows`) |
| `[device]` | manual checklist on a real iPhone | before each release |

Behaviour details and formulas referenced below are in [`SPEC.md`](SPEC.md).

---

### Epic 0 — Foundation

**US-0.1** As a new user, I want to open the app and start right away without signing up, so that I don't give up before I see any value.
- **AC-0.1.1** `[e2e]` Given a fresh install, when I open the app, then the Wardrobe tab with its empty state is shown, with no sign-up or login screen.
- **AC-0.1.2** `[e2e]` Given no connection to the server, when I open the app, then I see "We couldn't connect…" with **Try again**, and the app does not crash.

**US-0.2** As a user, I want my data to stay when I close the app or lose connection briefly, so that I don't lose my wardrobe.
- **AC-0.2.1** `[device]` Given I added items, when I force-quit and reopen the app, then the same items are shown (same anonymous account).
- **AC-0.2.2** `[device]` Given a save fails because of the network, when the error appears, then the form keeps all entered values and I can save again.
- **AC-0.2.3** `[db]` Given two users, when user B queries any table or storage folder, then none of user A's rows or files are returned, and B cannot insert, update or delete them.

**US-0.3** As a developer, I want lint, typecheck, tests, the iOS build and migrations to run on every push, so that main is always working.
- **AC-0.3.1** `[build]` Given a push or PR, when CI runs, then the jobs *checks*, *database* and *ios* run, and a failure in any of them marks the commit red.
- **AC-0.3.2** `[build]` Given a compiler or E2E failure, when the job fails, then the error text is published as a GitHub annotation.

### Epic 1 — Digital wardrobe

**US-1.1** As a user, I want to take a photo of a clothing item, so that I can add it to my wardrobe in seconds.
- **AC-1.1.1** `[device]` Given the camera permission, when I tap **+ → Take photo** and take a photo, then the Add item form opens with the photo preview.
- **AC-1.1.2** `[device]` Given I denied camera access, when I tap Take photo, then I see "Camera access needed" with a hint to Settings, and Choose from library still works.

**US-1.2** As a user, I want to pick several photos from my library at once, so that I can add old photos quickly.
- **AC-1.2.1** `[device]` Given I select 5 photos, when the form opens, then the title shows "Item 1 of 5", and after **Save** or **Skip** the next photo opens; after the last one the sheet closes.
- **AC-1.2.2** `[device]` Given I select more than 20 photos, then the picker stops at 20.

**US-1.3** As a user, I want the background removed automatically on my phone, so that my wardrobe looks clean, items can be combined and my photos stay private.
- **AC-1.3.1** `[device]` Given a photo of one item on a plain background, when it is processed, then the preview shows the item without background within 5 s.
- **AC-1.3.2** `[unit]` Given Vision finds no subject, when processing ends, then the original photo is kept, the note "Couldn't find the item in the photo…" is shown, and Save still works.
- **AC-1.3.3** `[device]` Given an item whose background removal failed, when I tap **Retry background removal** on its detail, then a cutout is created or a clear message is shown.

**US-1.4** As a user, I want to set category, brand, size, price, season and purchase date, so that I can find and evaluate items later.
- **AC-1.4.1** `[unit]` Given no category, when I tap Save, then "Choose a category" is shown and nothing is saved.
- **AC-1.4.2** `[unit]` Given price "49,90", when I save, then 49.90 is stored; given "abc", then "Enter a price like 49.99" is shown.
- **AC-1.4.3** `[unit]` Given date "1.1.2026", then "Use the format 2026-11-26" is shown.
- **AC-1.4.4** `[unit]` Given I saved a size for the brand (Settings), when I type that brand, then "Your *Brand* size: *X*" is shown under Size.

**US-1.5** As a user, I want colours detected automatically (and editable), so that I don't have to tag them myself.
- **AC-1.5.1** `[unit]` Given a cutout that is 60 % navy, 30 % white, 10 % red, when colours are detected, then navy, white and red are suggested in that order; clusters under 8 % are ignored.
- **AC-1.5.2** `[unit]` Given I removed or added a colour, when the item is processed again, then my colours are kept.

**US-1.6** As a user, I want to filter my wardrobe by category, colour and season, so that I can find things fast.
- **AC-1.6.1** `[unit]` Given filter *Tops*, then only tops are shown; tapping *Tops* again clears the filter.
- **AC-1.6.2** `[unit]` Given filter colour *navy*, then items with any navy-named colour are shown, even if the hex differs.
- **AC-1.6.3** `[unit]` Given filter *Winter*, then winter items and items without seasons are shown.
- **AC-1.6.4** `[device]` Given 300 items, when I scroll the grid, then scrolling stays smooth.

**US-1.7** As a user, I want to edit, archive (sold / donated) or delete an item, so that my wardrobe stays accurate.
- **AC-1.7.1** `[device]` Given an item, when I edit its name and save, then the grid and detail show the new name.
- **AC-1.7.2** `[unit]` Given an archived item, then it is not in the grid or the outfit drawer, but its price still counts in *Spent*.
- **AC-1.7.3** `[db]` Given I delete an item and confirm, then its wears and its places in outfits are deleted too.

**US-1.8** As a user with Apple Intelligence, I want category, season and a short name suggested from the photo, so that adding an item takes seconds.
- **AC-1.8.1** `[unit]` Given AI is available and returns a valid suggestion, then category, name and seasons are filled in and marked **✨ Suggested**.
- **AC-1.8.2** `[unit]` Given I already chose a category, when the suggestion arrives, then my category is not changed.
- **AC-1.8.3** `[unit]` Given the AI returns an unknown category or takes longer than 10 s, then nothing is filled in and no error is shown.
- **AC-1.8.4** `[device]` Given 10 typical photos on an Apple Intelligence iPhone, then at least 8 categories are correct without edits.

**US-1.9** As a user without Apple Intelligence, I want the same form to work manually, so that the app is still fully usable.
- **AC-1.9.1** `[unit]` Given AI is not available, turned off or not ready, then no AI call is made and the form is empty except detected colours.
- **AC-1.9.2** `[unit]` Given the native module is missing (e.g. an outdated build), then background removal, colours and AI return empty results and adding items still works manually.

### Epic 2 — Outfit builder

**US-2.1** As a user, I want to drag items from my wardrobe onto a canvas, so that I can see how they look together.
- **AC-2.1.1** `[device]` Given the builder, when I tap an item in the drawer, then it appears on the canvas on top of the others and is selected.
- **AC-2.1.2** `[unit]` Given several added items, then each new item is placed slightly offset from the previous one.

**US-2.2** As a user, I want to move, resize, rotate and reorder items on the canvas, so that the outfit looks realistic.
- **AC-2.2.1** `[device]` Given an item, when I drag, pinch and rotate it with two fingers, then it follows my fingers smoothly and stays inside the canvas.
- **AC-2.2.2** `[unit]` Scale is limited to 0.2–3×, rotation is normalised to −180…180°, position to the canvas.
- **AC-2.2.3** `[unit]` Given a selected item, when I tap **Bring forward** / **Send back**, then it swaps layers with its neighbour; at the top or bottom nothing changes.

**US-2.3** As a user, I want to save an outfit with a name and tags (work, party, casual), so that I can reuse it.
- **AC-2.3.1** `[device]` Given an empty canvas, then Save is disabled; given a name is missing, then "Give your outfit a name" is shown.
- **AC-2.3.2** `[device]` Given I save, then the outfit appears in the gallery with a preview without the selection outline, and reopening it in the builder restores every position, size, rotation and layer.
- **AC-2.3.3** `[unit]` Given custom tag "  Date Night ", then it is stored as `date-night`.

**US-2.4** As a user, I want to browse saved outfits in a gallery and filter them by tag, so that I can decide what to wear quickly.
- **AC-2.4.1** `[e2e]` Given no outfits, then the Outfits tab shows "Combine your clothes into outfits." with **Create outfit**.
- **AC-2.4.2** `[device]` Given outfits with tags, when I tap a tag chip, then only outfits with that tag are shown.

**US-2.5** As a user, I want to see all outfits that contain a given item, so that I know how versatile it is.
- **AC-2.5.1** `[unit]` Given an item used in 2 outfits, then its detail shows "In 2 outfits" with both previews.

### Epic 3 — Wishlist and match check

**US-3.1** As a user, I want to add an item I'm considering with a photo, link, price and shop, so that I don't forget it.
- **AC-3.1.1** `[e2e]` Given the Add to wishlist form with category, link and price, when I save, then the wish is in *Waiting* with its price.
- **AC-3.1.2** `[unit]` Given link "zalando.sk/…" without https, then "Paste a full link starting with https://" is shown; given a valid link and empty shop, then the shop is filled from the domain.

**US-3.2** As a user, I want to share a product page from Safari into the app, so that adding is one step.
- **AC-3.2.1** `[build]` The app contains a share extension "Save to Hanger" that accepts a web page, a link, text and one image.
- **AC-3.2.2** `[device]` Given a product page in Safari, when I tap Share → Save to Hanger, then Hanger opens Add to wishlist with the link, shop and page title filled in.
- **AC-3.2.3** `[unit]` Given the page title "Linen shirt | Zara Slovakia", then the name is "Linen shirt"; given only text containing a link, then the link is extracted; given a share without link or image, then nothing opens.
- **AC-3.2.4** `[device]` Given an image shared from Photos, then it is processed like a picked photo (cutout + colours).

**US-3.3** As a user, I want to see similar items I already own, so that I don't buy a duplicate.
- **AC-3.3.1** `[unit]` Given a navy top on the wishlist and two navy tops in the wardrobe, then both are shown under "⚠ You already own something similar", closest colour first, at most 6.
- **AC-3.3.2** `[unit]` Archived items are never shown as similar.

**US-3.4** As a user, I want to see how many of my items match the new item's colours, so that I know whether it fits my wardrobe.
- **AC-3.4.1** `[unit]` Given an orange top and a wardrobe with blue jeans, black shoes and a green skirt, then "Goes with a few things (2)" lists the jeans and the shoes.
- **AC-3.4.2** `[unit]` A dress never "goes with" tops or bottoms, and items of the same category never go with each other.

**US-3.5** As a user, I want to store my size for each brand and see it when I add a wishlist item from that brand, so that I order the right size.
- **AC-3.5.1** `[unit]` Given sizes "Zara: M" and "Zara · Shoes: 39", then a Zara top shows M and Zara shoes show 39; brand matching ignores case and spaces.
- **AC-3.5.2** `[db]` Given a size for the same brand and category already exists, then a second one is rejected.

**US-3.6** As a user, I want to add a wish from a screenshot of a shop and have brand, name and price filled in, so that I don't retype them.
- **AC-3.6.1** `[unit]` Given a screenshot with "€149.00" and no AI, then the price 149.00 EUR is filled in.
- **AC-3.6.2** `[unit]` Given AI is available, then brand, name, price and category are filled in and marked as read from the screenshot.

### Epic 4 — Cool-off timer

**US-4.1** As a user, I want each wishlist item to get a waiting period (7 / 14 / 30 days), so that I avoid impulse buys.
- **AC-4.1.1** `[e2e]` Given the default setting, when I add a wish, then it shows "14 days left".
- **AC-4.1.2** `[db]` Given cooloff 7 days, then `decide_at` = created + 7 days, set by the database.
- **AC-4.1.3** `[device]` Given a waiting wish, then Bought / Skip are hidden until I tap **Decide early?**.

**US-4.2** As a user, I want a notification when the waiting period ends, so that I make a conscious decision.
- **AC-4.2.1** `[unit]` Given decide_at at 10:00, then the reminder is at 18:00 the same day; given 21:30, then at 21:30; given a past time, then no reminder.
- **AC-4.2.2** `[device]` Given the reminder fires, when I tap it, then the wish detail opens.
- **AC-4.2.3** `[device]` Given I decide or delete the wish before the reminder, then no reminder is shown.

**US-4.3** As a user, I want to mark the item as **Bought** and have it move into my wardrobe with its details, so that I don't enter it twice.
- **AC-4.3.1** `[device]` Given a due wish with a photo, when I tap Bought, then a wardrobe item with the same category, name, brand, price, photo and colours and today's purchase date exists, and the wish is in History as *Bought*.
- **AC-4.3.2** `[device]` Given a wish without a photo, when I tap Bought, then "Add a photo first" is shown and nothing changes.

**US-4.4** As a user, I want to mark the item as **Skipped** and see the money saved, so that I feel rewarded for not buying.
- **AC-4.4.1** `[unit]` Given skipped wishes of €89 and €40 and a bought one of €50, then money saved is €129.
- **AC-4.4.2** `[device]` Given I skip, then "Nice! You saved €89." is shown and the wishlist header shows the total saved.

### Epic 5 — Cost per wear and stats

**US-5.1** As a user, I want to tap "Worn today" on an item or an outfit, so that tracking takes one second.
- **AC-5.1.1** `[db]` Given I tap Worn today twice on the same day, then only one wear exists.
- **AC-5.1.2** `[device]` Given an outfit with 3 items, when I tap Worn today, then each item gets one wear and the button shows "✓ Worn today"; tapping again removes today's wears.

**US-5.2** As a user, I want to see how many times I wore an item and its cost per wear, so that I know if it was worth it.
- **AC-5.2.1** `[unit]` Given price €100 and 50 wears, then cost per wear is €2; given 0 wears, then €100; given no price, then "—".

**US-5.3** As a user, I want a wear calendar, so that I can see and fix what I logged.
- **AC-5.3.1** `[unit]` The calendar starts weeks on Monday and shows every day of the month.
- **AC-5.3.2** `[device]` Given a day with wears, when I tap it, then the worn items are listed and **Remove these wears** deletes them.

**US-5.4** As a user, I want a stats screen with money spent, money saved, most-worn and never-worn items, so that I learn from my habits.
- **AC-5.4.1** `[unit]` Given items €120 (3 wears), €15 (1 wear), no price, and archived €30, then Spent = €165, Most worn = coat 3×, tee 1×, Never worn = the item without wears (archived excluded).
- **AC-5.4.2** `[e2e]` Given no data, then the Stats tab shows "Log what you wear to see what's worth it."

---

### Release plan

The detailed plan for each step — goal, stories, tasks, files, definition of done, verification and risks — is in [`PLAN.md`](PLAN.md).

| Step | Content | Stories |
|---|---|---|
| 1 | Project setup, anonymous sign-in, CI | US-0.1, 0.3 |
| 2 | Database schema, RLS, storage | US-0.2 |
| 3 | Add item, upload, item form | US-1.1, 1.2, 1.4 |
| 4 | Swift module: background removal, colours, AI tagging + fallback | US-1.3, 1.5, 1.8, 1.9 |
| 5 | Wardrobe grid, filters, detail, edit / archive | US-1.6, 1.7 |
| 6 | Outfit canvas and saving | US-2.1 – 2.3 |
| 7 | Outfit gallery, tags, outfits with an item | US-2.4, 2.5 |
| 8 | Wishlist, Safari sharing, screenshot reading, brand sizes, match check | US-3.1 – 3.6 |
| 9 | Cool-off reminders, Bought / Skipped | US-4.1 – 4.4 |
| 10 | Wear logging, calendar, cost per wear, stats | US-5.1 – 5.4 |
| 11 | iOS build + simulator E2E in CI, polish, device test round | all (NFRs) |
