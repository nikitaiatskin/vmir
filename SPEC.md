# SPEC — Hanger functional specification

This document defines **what the app does**: behaviour of every feature, rules and formulas, states, edge cases and non-functional requirements.
- **Why** and for whom, user stories and their **acceptance criteria (AC-x.y)**: [`project.md`](project.md)
- **How** it is built (data model, native module, CI): [`ARCHITECTURE.md`](ARCHITECTURE.md)
- **How** it looks: [`STYLEGUIDE.md`](STYLEGUIDE.md) · **How** it is verified: [`TESTING.md`](TESTING.md)

Words used: *item* = a piece of clothing in the wardrobe; *wish* = an item on the wishlist; *cutout* = photo with the background removed; *AI* = Apple Intelligence on the device.

---

## 1. Global behaviour

### 1.1 First launch and account
- The app opens directly on the Wardrobe tab. There is no sign-up, onboarding or login screen (AC-0.1).
- On first launch an anonymous account is created in the background. The same account is used after restarts and app updates (AC-0.2).
- If the account cannot be created (offline, server down), a full-screen message says *"We couldn't connect. Check your internet connection and try again."* with a **Try again** button. The app never shows a blank screen or crashes.
- Reinstalling the app or changing phones creates a new empty account (no account linking in the MVP — see non-goals).

### 1.2 Navigation
Four tabs: **Wardrobe · Outfits · Wishlist · Stats**. Settings opens from the gear icon on the Wardrobe tab. Add item, Add to wishlist and Edit item open as modal sheets.

### 1.3 Screen states
Every list screen has exactly four states:

| State | Shown when | Content |
|---|---|---|
| Loading | first fetch | spinner or shimmer tiles |
| Empty | no data | one sentence + one action (copy in STYLEGUIDE §7) |
| Error | fetch failed | "Something went wrong. Check your connection and try again." + **Try again** |
| Content | data | the list; pull to refresh |

Errors never show codes or technical text (§5).

### 1.4 AI suggestions (applies to every AI feature)
1. AI runs only if the iPhone reports Apple Intelligence as *available*. Otherwise the feature silently uses its manual path; no error is shown (AC-1.9).
2. A suggestion never overwrites a field the user has already changed.
3. Every suggested field shows **✨ Suggested** until the user edits it.
4. Nothing suggested is saved without the user pressing **Save** (the user always sees it first).
5. If the AI does not answer within **10 s** or answers with an invalid value, the suggestion is dropped and the form stays as it is.
6. Settings → Apple Intelligence shows one of four statuses: *On*, *Turned off*, *Getting ready*, *Not available on this iPhone*.

### 1.5 Permissions
| Permission | Asked when | If denied |
|---|---|---|
| Camera | first **Take photo** | alert "Camera access needed — you can allow it in Settings → Hanger"; library still works |
| Photos | first **Choose from library** | same alert; camera still works |
| Notifications | first wish is saved | wishes work; no reminder; Settings → **Allow reminders** opens iOS Settings |

---

## 2. Features

### 2.1 Wardrobe (Epic 1 — US-1.4, US-1.6, US-1.7)
**Grid.** Active items, newest first, 3 columns. Each tile shows the cutout (or the original photo if the cutout failed) on a muted square.

**Filters.** Three independent chip rows; tapping a selected chip clears it. Filters combine with AND.
- *Category*: one of the 7 categories.
- *Colour*: one chip per plain colour name present in the wardrobe (§3.6); shown only if the wardrobe has ≥ 2 colour names. An item matches if any of its colours has that name.
- *Season*: an item matches if it has that season **or has no seasons** (= all year).
- No match → "Nothing matches these filters." (filters stay visible).

**Item detail.** Large image, colour dots with names, wear count, cost per wear (§3.1), last worn date, **Worn today**, facts (category, brand, size, price, bought on, seasons — empty seasons shown as "All year"), outfits that contain the item (US-2.5), and actions:
- **Edit** → the same form as Add item.
- **Archive (sold / donated)** → item leaves the grid and the outfit drawer but stays in money-spent statistics; **Move back to wardrobe** restores it.
- **Delete** → confirmation *"Delete this item? It will also be removed from your outfits and stats."*; deletes the item, its wears and its places in outfits.
- **Retry background removal** → shown only when background removal failed (§2.2).

### 2.2 Add item (Epic 1 — US-1.1, 1.2, 1.3, 1.5, 1.8, 1.9)
1. User taps **+** → *Take photo* or *Choose from library*. The library allows up to **20 photos** at once; they are processed one by one ("Item 2 of 5") and each can be **Skipped**.
2. The photo is resized (§3.5) and the background is removed on the phone. While it runs, the preview shimmers and says "Removing background…".
3. If no item is found in the photo, the original photo is kept with the note *"Couldn't find the item in the photo, so the original is kept."* — saving is still possible.
4. Up to 3 colours are detected (§3.6) and filled in, marked **✨ Suggested**.
5. If AI is available, category, a short name (≤ 4 words) and seasons are suggested (§1.4). Brand, size, price and purchase date are never guessed.
6. Form fields and validation:

| Field | Required | Rule | Error text |
|---|---|---|---|
| Category | yes | one of 7 | "Choose a category" |
| Name | no | ≤ 80 chars | — |
| Colours | no | 0–3; tap to remove, tap a swatch to add | — |
| Seasons | no | any of 4; none = all year | — |
| Brand | no | ≤ 60 chars; shows "Your *Brand* size: *X*" if a brand size is saved (§2.7) | — |
| Size | no | ≤ 20 chars | — |
| Price | no | number ≥ 0; accepts "49.99", "49,99", "€ 49", "1 299" | "Enter a price like 49.99" |
| Bought on | no | YYYY-MM-DD | "Use the format 2026-11-26" |

7. **Save** uploads the photo and cutout, creates the item and closes the sheet (or moves to the next photo). On failure: alert *"Couldn't save — Check your connection and try again."*; the form keeps its values.

### 2.3 Outfits (Epic 2 — US-2.1 … 2.5)
**Builder.** Canvas on the top half, item drawer (category chips + horizontal list of active items) below.
- Tap an item in the drawer → it is placed on the canvas, on top of all others, slightly offset from the previous one, and selected.
- One finger drags; two fingers pinch (scale **0.2–3×**) and rotate — simultaneously. Items stay inside the canvas.
- Tap an item → selected (dashed outline); toolbar: **Bring forward**, **Send back**, **Remove**. Tap the empty canvas → deselect.
- **Save** (disabled while the canvas is empty) → sheet with *Name* (required, ≤ 60) and *Tags* (work, casual, party, sport + custom tags, normalised to lower-case-with-dashes). A snapshot of the canvas (without selection outline) is stored as the preview.
- Editing an outfit opens the builder with all items in their saved positions; saving replaces the old version.

**Gallery.** 2 columns: preview, name, "*n* items · tags". Tag chips filter the gallery.
**Outfit detail.** Preview, name, tags, **Worn today** (logs every item of the outfit), the items (tap → item detail), **Edit**, **Delete** (*"Your clothes stay in the wardrobe."*).

### 2.4 Wishlist (Epic 3 — US-3.1 … 3.6)
**Ways to add a wish:**

| Entry | What gets filled in |
|---|---|
| **Photo / From library** | image → cutout + colours (like §2.2) |
| **Shop screenshot** | image → cutout + colours; text on the screenshot is read: price always (pattern "€49.99", "39,95 EUR"); with AI also brand, product name and category (§1.4) |
| **Paste link** | link from the clipboard; shop name from the domain ("zalando.sk" → "Zalando"); no link → alert "No link on the clipboard" |
| **Share from Safari** (or any app) → **Save to Hanger** | the app opens Add to wishlist with the link, the shop, and the page title as name (shop suffix removed: "Linen shirt \| Zara Slovakia" → "Linen shirt"); a shared image is processed like a photo |
| Deep link `hanger://add-wish?url=…` | same as a shared link (for Shortcuts) |

Fields: Category (required), Name, Brand (with brand-size hint), Price, Link (must start with http:// or https:// — "Paste a full link starting with https://"), Shop, **Wait before deciding** 7 / 14 / 30 days (default from Settings, initially 14). A photo is optional, but only a wish with a photo can be marked **Bought** (the wardrobe needs an image).

**List.** Sections, empty sections hidden:
1. **Decide now** — waiting time is over (badge "Decide now").
2. **Waiting** — badge "*n* days left", soonest first.
3. **History** — bought / skipped, newest decision first.
Above the list: *"You saved €X by waiting."* when X > 0 (§3.3).

**Wish detail.** Image, name, brand · price · shop, "Your *brand* size: *X*", **Open in shop ↗** (in-app browser), **Match check** card (§3.2), the decision area (§2.5) and **Remove from wishlist**.

### 2.5 Cool-off and decision (Epic 4 — US-4.1 … 4.4)
- Before the decision time, the detail shows the countdown, "We'll remind you when it's time to decide." and **Decide early?**. Bought / Skip appear only after that extra tap — friction on purpose.
- At the reminder time (§3.3) a notification says **"Still want it?"** with brand, name and price. Tapping it opens the wish.
- **Skip** (label "Skip — save €89") → decision *skipped*, the price counts as saved, a confirmation "Nice! You saved €89." is shown.
- **Bought** → a wardrobe item is created from the wish (category, name, brand, price, currency, photo, cutout, colours, purchase date = today); the wish moves to History as *Bought*. The user does not enter anything twice.
- Deciding or removing a wish cancels its reminder.

### 2.6 Wears and stats (Epic 5 — US-5.1 … 5.4)
- **Worn today** on an item or an outfit logs today's date (local time) for the item(s). Pressing it again the same day removes today's wear (undo). An item can be worn at most once per day.
- **Stats** tab: tiles *Spent*, *Saved by waiting*, *Avg cost per wear*, *Wears logged*; *Most worn* (top 5 with counts); *Never worn* (active items without wears, with price); **wear calendar** (month view, Monday first, days with wears filled; ‹ › change month). Tapping a day lists what was worn and offers **Remove these wears**.

### 2.7 Settings and privacy
- Apple Intelligence status (§1.4).
- Default waiting time for new wishes (7 / 14 / 30), stored on this device.
- **Allow reminders** (asks, or opens iOS Settings if denied before).
- **My sizes by brand**: brand + size, optionally for one category ("Zara · Shoes: 39"). Lookup prefers the category-specific size, then the brand-wide size; brand matching ignores case and spaces. Duplicate brand+category → "Already saved".
- **Delete all my data** → confirmation → deletes all items, outfits, wishes, wears, sizes, all photos and all scheduled reminders. Cannot be undone.

---

## 3. Business rules and formulas

### 3.1 Cost per wear
```
costPerWear(item) = price_cents / max(wearCount, 1)        rounded to whole cents
```
- No price → "—". Shown in the item's currency; whole amounts without decimals ("€89"), otherwise 2 decimals ("€49.99").
- *Avg cost per wear* (Stats) = mean of costPerWear over all items **with a price**, archived included.
- *Spent* = sum of prices of all items, archived included.

### 3.2 Match check (wish → wardrobe)
Compared against **active** items only.
- **Similar** = same category **and** min ΔE2000 between any wish colour and any item colour **≤ 12**. Sorted by that distance, max **6**. If ≥ 1 → warning *"⚠ You already own something similar"*, else "Nothing similar in your wardrobe."
- **Goes with** = items of another *slot* with at least one compatible colour pair (or with no colours on either side). Slots: a dress fills top + bottom, so dresses don't "go with" tops/bottoms and vice versa; items of the same category never "go with" each other.
- **Compatible colours** = either colour is *neutral*, or hue distance < 30° (analogous), or 150°–210° (complementary).
- **Neutral** = saturation < 15 %, or lightness < 12 % or > 92 %, or beige (hue 25–50°, s < 50 %, l > 60 %), or navy (hue 210–250°, l < 30 %).
- **Score** = number of "goes with" items → label: 0 "Doesn't match much yet", 1–4 "Goes with a few things", ≥ 5 "Goes with lots of your wardrobe".

### 3.3 Cool-off
```
decide_at   = created_at + cooloff_days            (cooloff_days ∈ {7, 14, 30})
daysLeft    = ceil((decide_at − now) / 24 h), 0 if past
reminder_at = 18:00 local time on decide_at's day, or decide_at itself if it is later than 18:00;
              no reminder if reminder_at is in the past
moneySaved  = Σ price_cents of wishes with decision = skipped
```
Labels: "*n* days left" / "1 day left" / "Decide now".

### 3.4 Wears
- One wear = (item, local calendar date). Unique per item per day; logging twice is a no-op.
- An outfit wear creates one wear per item and remembers the outfit.
- Deleting an item deletes its wears; deleting an outfit keeps the wears.

### 3.5 Images
- Before upload: longest side ≤ 1600 px, JPEG quality 0.8. Cutouts are PNG with transparency.
- Images are private to the user (signed links valid 1 hour, cached on the device).

### 3.6 Colours
- Up to **3** dominant colours from the cutout's opaque pixels (k-means, k = 5, 64×64 sample); clusters under **8 %** of pixels are ignored; clusters closer than ΔE 8 are merged; biggest first.
- *Plain colour name* = nearest (ΔE2000) of 16 named colours: black, white, grey, beige, brown, navy, blue, light blue, green, olive, yellow, orange, red, burgundy, pink, purple. Used for filters, AI prompts and accessibility labels.
- Colours edited by the user are never overwritten by a later re-detection.

---

## 4. Screens

| Route | Screen | Spec |
|---|---|---|
| `/(tabs)/wardrobe` | Wardrobe grid + filters | §2.1 |
| `/(tabs)/wardrobe/[itemId]` | Item detail | §2.1 |
| `/add-item` (modal) | Add item | §2.2 |
| `/edit-item/[id]` (modal) | Edit item | §2.1, §2.2 |
| `/(tabs)/outfits` | Outfit gallery | §2.3 |
| `/(tabs)/outfits/builder` | Outfit builder (`?outfitId=` to edit) | §2.3 |
| `/(tabs)/outfits/[outfitId]` | Outfit detail | §2.3 |
| `/(tabs)/wishlist` | Wishlist | §2.4 |
| `/(tabs)/wishlist/[wishId]` | Wish detail + decision | §2.4, §2.5 |
| `/add-wish` (modal) | Add to wishlist (`?url=&title=&image=`) | §2.4 |
| `/(tabs)/stats` | Stats + wear calendar | §2.6 |
| `/settings` | Settings | §2.7 |

---

## 5. Non-functional requirements

| Area | Requirement | Checked by |
|---|---|---|
| Speed | Adding an item (photo → saved) ≤ 30 s on iPhone 15; 20 items in ≤ 10 min | device checklist |
| Smoothness | Wardrobe grid scrolls without dropped frames with 300 items; canvas gestures run on the UI thread | device checklist |
| Offline | No crash without network; every failed save shows a retryable message and keeps the input | E2E smoke + device |
| Privacy | Photos processed on the device; no analytics SDK; data visible only to its owner (RLS); "Delete all my data" removes rows, files and reminders | RLS tests, code review |
| Accessibility | Every control has an accessibility label; Dynamic Type up to 180 %; text contrast ≥ 4.5:1 in light and dark mode | unit test (contrast), device checklist |
| Errors | Plain-language messages only, never codes | code review |
| Compatibility | iOS 17+; AI features iOS 26+ with Apple Intelligence; app fully usable without AI | CI iOS build, device checklist |

---

## 6. Traceability

| Epic | Stories | Spec | Code (main files) | Tests |
|---|---|---|---|---|
| 0 Foundation | US-0.1 – 0.3 | §1.1 | `src/lib/auth.tsx`, `supabase/migrations`, `.github/workflows` | `rls_test.sql`, Maestro smoke |
| 1 Wardrobe | US-1.1 – 1.9 | §2.1, §2.2, §3.5, §3.6 | `app/add-item.tsx`, `src/features/{items,color,vision}.ts`, `modules/hanger-vision` | `items`, `color`, `vision`, `components` |
| 2 Outfits | US-2.1 – 2.5 | §2.3 | `app/(tabs)/outfits/*`, `src/components/outfit-canvas.tsx`, `src/features/outfits.ts` | `outfits` |
| 3 Wishlist | US-3.1 – 3.6 | §2.4, §3.2 | `app/add-wish.tsx`, `src/features/{match,share,wish-form}.ts` | `wishlist`, `share`, `money`, Maestro `wishlist-link` |
| 4 Cool-off | US-4.1 – 4.4 | §2.5, §3.3 | `src/features/cooloff.ts`, `src/lib/notifications.ts`, `src/api/wishes.ts` | `wishlist` |
| 5 Wears & stats | US-5.1 – 5.4 | §2.6, §3.1, §3.4 | `src/features/wear-stats.ts`, `app/(tabs)/stats` | `wear-stats` |
