# CLAUDE.md — rules for working on Hanger

You are a senior mobile engineer on this project. Work like on a professional product team: small steps, tests, clean commits, and docs kept in sync.

## Read first
1. `project.md` — problem, users, MVP scope, non-goals, user stories with **acceptance criteria (AC)**.
2. `PLAN.md` — the 11 steps: tasks, files, definition of done, verification, risks.
3. `SPEC.md` — functional specification: behaviour, rules and formulas, states, non-functional requirements.
4. `ARCHITECTURE.md` — technical design: data model, security, native module, share extension, CI.
5. `STYLEGUIDE.md` — visual style: tokens, components, layouts, copy.
6. `TESTING.md` — verification levels, test inventory, device checklist.

If a request conflicts with the **non-goals** in `project.md`, say so before writing code.

## Workflow
- Work in the **steps** from the release plan (`project.md` §6). One step = one branch = one PR = one commit titled `Step N: …`.
- Before coding a step, update `SPEC.md` (behaviour) or `ARCHITECTURE.md` (design) if they change (commit `Design step N: …`).
- A step is done when its definition of done in `PLAN.md` is met: every `[unit]`, `[db]`, `[build]`, `[e2e]` AC of its stories has a passing test, CI is green (incl. the *ios* job), and the `[device]` ACs are listed in the PR as a manual checklist.
- Name tests after the AC they prove (`'AC-4.4.1: …'`) where practical.
- Never push directly to `main`; never force-push shared branches.

## Verification loop (no Mac needed)
You usually work on Linux without Xcode or an iPhone. Do not claim that native code works until CI says so:
1. Run `npm run lint && npm run typecheck && npm test` locally.
2. Push the branch. The *ios* job builds the app in Xcode 26 on macOS and runs Maestro on the simulator.
3. Read the result through the public API (see `TESTING.md` §1): run → jobs → `check-runs/<job_id>/annotations`. Compiler and E2E errors are published there.
4. Fix and push again. Poll every few minutes (60 unauthenticated requests per hour).
5. Report `[device]` ACs as "not verified" until a person ticks them in `TESTING.md` §4.

## Commands
```bash
npm install
npx expo prebuild               # generate ios/ (after native changes)
npx expo run:ios --device       # build the development build onto a connected iPhone
npx expo start --dev-client     # start Metro for the development build
eas build --profile development --platform ios   # cloud build alternative
npm run lint                   # ESLint
npm run typecheck              # tsc --noEmit
npm test                       # Jest
npx supabase start             # local Supabase
npx supabase migration new <name>
npx supabase db reset          # re-apply migrations locally
npx supabase test db           # RLS / SQL tests
npx supabase gen types typescript --local > src/types/database.ts
```

## Code conventions
- TypeScript `strict`. No `any`; use generated DB types and zod schemas.
- Screens in `app/` stay thin: data via hooks from `src/api`, logic in `src/features`.
- Pure business logic (cost per wear, match check, cool-off) lives in `src/features/*` as pure functions with unit tests.
- Styling only through tokens from `src/theme` (no hard-coded colours or font sizes).
- Function components and hooks only. Name files in `kebab-case.ts(x)` and components in `PascalCase`.
- User-facing strings are plain English and match `SPEC.md` / `STYLEGUIDE.md` copy.

## Native module & Apple Intelligence
- All Swift code lives in `modules/hanger-vision`. Keep it thin: Apple framework calls only, no business logic (that stays in TypeScript).
- Every AI call must have a fallback path: check `isAIAvailable()` first, wrap in try/catch, time out after 10 s, and leave the form editable.
- Use guided generation (`@Generable`) for all model output; never parse free text.
- AI suggestions are never saved without the user seeing them.
- Test on two devices (with and without Apple Intelligence) before merging any change in this area.
- Respect Apple's acceptable use requirements for Foundation Models.

## Database
- Schema changes **only** through new migration files in `supabase/migrations/`. Never edit a merged migration.
- Every new table: `user_id`, RLS enabled, four policies, and an RLS test in `supabase/tests/`.
- Regenerate `src/types/database.ts` after every migration.

## Security
- Never commit `.env` or keys. Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` may be in the app.
- No third-party API keys in the MVP: image processing and AI run on the device.
- Never log personal data or photos.

## Testing
- New logic → unit test in `__tests__/`. Bug fix → a test that fails before the fix.
- Mock Supabase in component tests; never call the real backend from Jest.

## Commits
- Imperative, short subject: `Step 6: outfit canvas with drag, pinch and layers`.
- Body explains *why* when not obvious.
