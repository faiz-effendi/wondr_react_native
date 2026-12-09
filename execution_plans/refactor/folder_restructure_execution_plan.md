# Execution Plan: feature-based folder restructure

> **Audience:** an AI coding agent (Claude Sonnet) working in this repository. Follow the phases **in order**. Each phase lists exact moves, the import fixes, and a **Done when** check. This is a **move-only refactor**: behaviour must not change. If something in the code conflicts with this plan, **stop and report**. Do not improvise.

## 0. Goal and hard rules

**Goal.** Reorganise `src/` from "grouped by file type" (`screens/`, `components/`, `constants/`, `services/`, …) into "grouped by feature", so that every feature lives in one folder and shared code is clearly separated:

```
src/
├── app/        how the app is assembled: App, navigation
├── features/   one folder per feature (call, card, auth, home, support, splash)
├── shared/     UI, hooks, theme and types used by 2+ features; knows nothing about features
├── lib/        infrastructure: http client, config, device id
└── assets/     unchanged
```

**Hard rules:**
1. **No behaviour change.** Only these edits are allowed:
   - moving files with `git mv`
   - changing import paths and the asset `require(...)` paths
   - the type/file splits listed in this plan (section 4.2)
   - creating the `index.ts` barrel files listed in this plan
   - the `tsconfig.json` alias (Phase 1) and the docs updates (Phase 7)

   Do not rename functions, components, props or variables. Do not reformat code. Do not "fix" anything you notice; list it in the final report instead.
2. **Always use `git mv`** (never delete + create) so `git log --follow` keeps each file's history.
3. **No new dependencies.** In particular, do **not** add `babel-plugin-module-resolver` or `tsconfig-paths`.
4. Keep the TypeScript rules of `execution_plans/feat_voip/voip_GUEST_execution_plan.md` §0.3: `strict`, no `any`/`as any`/`@ts-ignore`/`@ts-expect-error`/`@ts-nocheck`, no non-null `!`, extensionless imports, `import type` for type-only imports.
5. Do not touch `android/`, `ios/`, `node_modules/`, `app.json` (except the Phase 1 fallback step), `package.json` or `index.ts` (except Phase 6).
6. Run `npm run typecheck` at the end of **every** phase. Do not start the next phase until it passes with zero errors.
7. One commit per phase (section 9). Each commit must leave the app compiling.

**Stop and ask the user if:**
- `git status` is not clean before Phase 0.
- You find a file under `src/` that is not in the mapping table (section 4.1).
- A typecheck error appears that is **not** caused by an import path.
- Metro prints a new `Require cycle:` warning that mentions a file under `src/`.
- Both alias attempts in Phase 1 fail (then continue with relative imports, see Phase 1).

## 1. Project facts (verified 2026-12-09)

| Item | Value |
|---|---|
| Stack | Expo SDK `~58.1.0`, RN `0.88.1`, React `19.3.0`, TypeScript `~6.0.3` strict, Hermes, New Architecture |
| Entry | `index.ts` → `import App from './App'` → `registerRootComponent(App)`. `package.json` `main` is `index.ts` |
| tsconfig | `extends: "expo/tsconfig.base"`, `strict`, `forceConsistentCasingInFileNames`. No `paths`/`baseUrl` today |
| Navigation | `useState<ScreenName>` in `src/navigation/AppNavigator.tsx`. No navigation library (must stay that way) |
| Screens | Each screen is a folder `xxxScreen/` with `index.tsx` (default export) + `styles.ts` (`createStyles(u)`, `type Styles`) |
| Components | All default exports (`export default function X`) |
| Assets | `src/constants/Fonts.ts` and `src/constants/Images.ts` use `require('../assets/...')`. These paths **must** change when the files move |
| Size | ~50 source files, ~3,400 lines |
| OS | Windows. Git Bash is available |

## 2. Target structure

```
src/
├── app/
│   ├── App.tsx                                   (from /App.tsx)
│   └── navigation/
│       ├── AppNavigator.tsx
│       └── screens.ts                            (from constants/ScreenNames.ts + type ScreenName)
│
├── features/
│   ├── call/
│   │   ├── index.ts                              [NEW] public barrel
│   │   ├── CallContext.tsx
│   │   ├── callReasons.ts
│   │   ├── types.ts                              (from services/call/types.ts)
│   │   ├── api/
│   │   │   ├── types.ts                          (call DTOs from services/api/types.ts)
│   │   │   ├── callApi.ts
│   │   │   ├── guestApi.ts
│   │   │   └── errorMessages.ts
│   │   ├── services/
│   │   │   ├── callController.ts
│   │   │   ├── signalingClient.ts
│   │   │   ├── mediaEngine.ts
│   │   │   ├── audioRoute.ts
│   │   │   ├── micPermission.ts
│   │   │   └── activeCallStore.ts
│   │   ├── components/
│   │   │   └── GuestCallSheet.tsx
│   │   └── screens/
│   │       ├── callScreen/        (index.tsx, styles.ts)
│   │       └── callWaitingScreen/ (index.tsx, styles.ts)
│   │
│   ├── card/
│   │   ├── index.ts                              [NEW]
│   │   ├── cardInfo.ts
│   │   ├── types.ts                              [NEW] CardFlow, SheetStep, PinStage
│   │   ├── components/
│   │   │   ├── DigitalCard.tsx
│   │   │   └── MenuRow.tsx
│   │   └── screens/cardSettingsScreen/ (index.tsx, styles.ts)
│   │
│   ├── auth/      index.ts [NEW], screens/loginScreen/
│   ├── home/      index.ts [NEW], screens/homeScreen/
│   ├── support/   index.ts [NEW], screens/supportScreen/
│   └── splash/    index.ts [NEW], screens/splashScreen/
│
├── shared/
│   ├── components/   Button, BottomSheetModal, PinInput, Brand, CarouselDots, PartnerMarks, ShortcutGrid, WondrIcon
│   ├── hooks/        useScreenStyles, useBiometricAuth
│   ├── theme/        colors.ts, fonts.ts, images.ts, globalStyles.ts
│   └── types/        index.ts (IconName family, Shortcut, CardStatus, CardIntent)
│
├── lib/
│   ├── config/env.ts
│   ├── http/         httpClient.ts, types.ts (response envelope)
│   └── device/       deviceId.ts
│
└── assets/           unchanged
```

## 3. Rules of the new structure

### 3.1 Dependency direction

```
app  ──►  features  ──►  shared
  │          │
  └──────────┴──────►  lib
```

| From | May import | Must NOT import |
|---|---|---|
| `app/**` | `@/features/<x>` (barrel only), `@/shared/**`, `@/lib/**` | deep paths inside a feature (e.g. `@/features/call/services/...`) |
| `features/<x>/**` | its own files (relative), `@/shared/**`, `@/lib/**`, **other** features only through their barrel `@/features/<y>` | `@/app/**`; another feature's deep paths; **its own** `index.ts` barrel (causes require cycles) |
| `shared/**` | `@/shared/**`, `src/assets` | `@/features/**`, `@/app/**`, `@/lib/**` |
| `lib/**` | `@/lib/**` | everything else under `src/` |

The VoIP layer rules of `voip_GUEST_execution_plan.md` §3.3 still apply **inside** `features/call/` (screens/components must not import `services/callController`, `services/signalingClient`, `services/mediaEngine`, `api/callApi`, or `@/lib/http/httpClient`).

### 3.2 Import style

- **Different top-level area** (`app`, `features/<x>`, `shared`, `lib`) → use the alias: `import Button from '@/shared/components/Button';`
- **Same area** → use a relative path: `import { createStyles } from './styles';`, `import { useCall } from '../../CallContext';`
- Here "area" means: `app`, each single `features/<name>`, `shared`, `lib`.
- Keep import order as it is in each file; just replace the path string. Do not merge or split import lines.

### 3.3 Where code goes when adding things later

- A new feature → new folder `src/features/<name>/` with its own `index.ts`.
- Code goes into `shared/` only when **2 or more features** use it. Exception: generic UI primitives with no domain knowledge (`Button`, `BottomSheetModal`, `PinInput`) live in `shared/components` even if only one feature uses them today.
- `shared/types` holds `CardStatus` and `CardIntent` on purpose: they are navigation parameters passed between `support`, `card` and `app`, and `Shortcut` (shared) references `CardIntent`.

## 4. File mapping

### 4.1 Old → new

Use exactly these destinations. `[split]` and `[edit]` are explained in section 4.2 below the table.

| # | Old path | New path | Notes |
|---|---|---|---|
| 1 | `App.tsx` | `src/app/App.tsx` | Phase 6; update `index.ts` |
| 2 | `src/navigation/AppNavigator.tsx` | `src/app/navigation/AppNavigator.tsx` | Phase 6 |
| 3 | `src/constants/ScreenNames.ts` | `src/app/navigation/screens.ts` | Phase 6; receives `ScreenName` type in Phase 2 |
| 4 | `src/config/env.ts` | `src/lib/config/env.ts` | |
| 5 | `src/services/api/httpClient.ts` | `src/lib/http/httpClient.ts` | |
| 6 | `src/services/api/types.ts` | `src/features/call/api/types.ts` | `[split]` envelope → `src/lib/http/types.ts` |
| 7 | `src/services/device/deviceId.ts` | `src/lib/device/deviceId.ts` | |
| 8 | `src/services/api/callApi.ts` | `src/features/call/api/callApi.ts` | |
| 9 | `src/services/api/guestApi.ts` | `src/features/call/api/guestApi.ts` | |
| 10 | `src/services/api/errorMessages.ts` | `src/features/call/api/errorMessages.ts` | CS-specific text; only `callController` uses it |
| 11 | `src/services/call/types.ts` | `src/features/call/types.ts` | |
| 12 | `src/services/call/callController.ts` | `src/features/call/services/callController.ts` | |
| 13 | `src/services/call/signalingClient.ts` | `src/features/call/services/signalingClient.ts` | |
| 14 | `src/services/call/mediaEngine.ts` | `src/features/call/services/mediaEngine.ts` | |
| 15 | `src/services/call/audioRoute.ts` | `src/features/call/services/audioRoute.ts` | |
| 16 | `src/services/call/micPermission.ts` | `src/features/call/services/micPermission.ts` | |
| 17 | `src/services/call/activeCallStore.ts` | `src/features/call/services/activeCallStore.ts` | |
| 18 | `src/context/CallContext.tsx` | `src/features/call/CallContext.tsx` | |
| 19 | `src/constants/CallReasons.ts` | `src/features/call/callReasons.ts` | |
| 20 | `src/components/call/GuestCallSheet.tsx` | `src/features/call/components/GuestCallSheet.tsx` | |
| 21 | `src/screens/callScreen/index.tsx`, `styles.ts` | `src/features/call/screens/callScreen/` | |
| 22 | `src/screens/callWaitingScreen/index.tsx`, `styles.ts` | `src/features/call/screens/callWaitingScreen/` | |
| 23 | `src/screens/cardSettingsScreen/index.tsx`, `styles.ts` | `src/features/card/screens/cardSettingsScreen/` | |
| 24 | `src/components/presentation/DigitalCard.tsx` | `src/features/card/components/DigitalCard.tsx` | only used by card |
| 25 | `src/components/presentation/MenuRow.tsx` | `src/features/card/components/MenuRow.tsx` | only used by card |
| 26 | `src/constants/CardInfo.ts` | `src/features/card/cardInfo.ts` | |
| 27 | `src/screens/loginScreen/` | `src/features/auth/screens/loginScreen/` | |
| 28 | `src/screens/homeScreen/` | `src/features/home/screens/homeScreen/` | |
| 29 | `src/screens/supportScreen/` | `src/features/support/screens/supportScreen/` | |
| 30 | `src/screens/splashScreen/` | `src/features/splash/screens/splashScreen/` | |
| 31 | `src/components/common/Button.tsx` | `src/shared/components/Button.tsx` | |
| 32 | `src/components/common/BottomSheetModal.tsx` | `src/shared/components/BottomSheetModal.tsx` | |
| 33 | `src/components/common/PinInput.tsx` | `src/shared/components/PinInput.tsx` | |
| 34 | `src/components/presentation/Brand.tsx` | `src/shared/components/Brand.tsx` | |
| 35 | `src/components/presentation/CarouselDots.tsx` | `src/shared/components/CarouselDots.tsx` | |
| 36 | `src/components/presentation/PartnerMarks.tsx` | `src/shared/components/PartnerMarks.tsx` | |
| 37 | `src/components/presentation/ShortcutGrid.tsx` | `src/shared/components/ShortcutGrid.tsx` | used by auth + home |
| 38 | `src/components/presentation/WondrIcon.tsx` | `src/shared/components/WondrIcon.tsx` | |
| 39 | `src/hooks/useScreenStyles.ts` | `src/shared/hooks/useScreenStyles.ts` | |
| 40 | `src/hooks/useBiometricAuth.ts` | `src/shared/hooks/useBiometricAuth.ts` | used by auth + support |
| 41 | `src/constants/Colors.ts` | `src/shared/theme/colors.ts` | |
| 42 | `src/constants/Fonts.ts` | `src/shared/theme/fonts.ts` | `[edit]` require paths |
| 43 | `src/constants/Images.ts` | `src/shared/theme/images.ts` | `[edit]` require paths |
| 44 | `src/styles/GlobalStyle.ts` | `src/shared/theme/globalStyles.ts` | |
| 45 | `src/types/index.ts` | `src/shared/types/index.ts` | `[split]` see below |
| — | `src/assets/**` | unchanged | |

### 4.2 Splits and edits

**`[split]` row 6, `src/services/api/types.ts`:**
- Move `ApiSuccess<T>`, `ApiErrorBody`, `ApiFailure` (verbatim) into a **new** file `src/lib/http/types.ts`.
- Everything else stays in the moved file `src/features/call/api/types.ts`.
- If `features/call/api/types.ts` still references any of the three envelope types after the split, add `import type { ... } from '@/lib/http/types';` at the top.
- `httpClient.ts` imports `ApiErrorBody` from `./types` (now `src/lib/http/types.ts`).

**`[split]` row 45, `src/types/index.ts`:** (do this in Phase 2)
- `ScreenName` → append (verbatim, with its doc comment) at the end of `src/constants/ScreenNames.ts`. The `screens` const it refers to is declared in that same file, so no import is needed there; the `import type { screens }` line disappears with the move. This file moves to `src/app/navigation/screens.ts` in Phase 6.
- `CardFlow`, `SheetStep`, `PinStage` → **new** file `src/features/card/types.ts`. `CardFlow` uses `CardIntent`, so add `import type { CardIntent } from '@/shared/types';`.
- Everything else (`CardStatus`, `CardIntent`, `MciGlyphName`, `ArtworkIconName`, `CustomIconName`, `IconName`, `Shortcut`) → `src/shared/types/index.ts` (via `git mv` of the original file, then delete the moved-out declarations).

**`[edit]` rows 42 and 43:** the files move one level deeper (`src/constants/` → `src/shared/theme/`). Change every `require('../assets/` to `require('../../assets/`. Do not change anything else in these files.

## 5. Barrels (`index.ts`)

Create exactly these files. They only re-export; no logic.

`src/features/call/index.ts`
```ts
export { CallProvider, useCall } from './CallContext';
export type { UseCallResult } from './CallContext';
export { default as CallScreen } from './screens/callScreen';
export { default as CallWaitingScreen } from './screens/callWaitingScreen';
export { default as GuestCallSheet } from './components/GuestCallSheet';
export type { CallState, GuestCallForm } from './types';
```

`src/features/card/index.ts`
```ts
export { default as CardSettingsScreen } from './screens/cardSettingsScreen';
```

`src/features/auth/index.ts` → `export { default as LoginScreen } from './screens/loginScreen';`
`src/features/home/index.ts` → `export { default as HomeScreen } from './screens/homeScreen';`
`src/features/support/index.ts` → `export { default as SupportScreen } from './screens/supportScreen';`
`src/features/splash/index.ts` → `export { default as SplashScreen } from './screens/splashScreen';`

Consumers outside the feature switch from default imports to named imports from the barrel, e.g. in `AppNavigator.tsx`: `import CallScreen from '../screens/callScreen';` becomes `import { CallScreen, CallWaitingScreen, useCall } from '@/features/call';`.

## 6. Phases

### Phase 0: Preflight (no code changes)
1. `git status` must be clean. If not, stop and ask.
2. `git checkout -b refactor/folder-structure` from the current branch (`feature/voip-guest-call`).
3. Baseline checks; both must pass before you change anything:
   - `npm run typecheck`
   - `npx expo export --platform android --output-dir "$TEMP/wondr-export-baseline"` (output outside the repo; never commit it)
4. Save the list of current files for the final check: `git ls-files src App.tsx > "$TEMP/files-before.txt"`.

**Done when:** both baseline checks pass.

### Phase 1: Path alias `@/`
1. In `tsconfig.json`, add to `compilerOptions` (do **not** add `baseUrl`; it is deprecated in TS 6 and not needed):
   ```json
   "paths": { "@/*": ["./src/*"] }
   ```
2. Proof of alias: in `App.tsx`, change `import AppNavigator from './src/navigation/AppNavigator';` to `import AppNavigator from '@/navigation/AppNavigator';`.
3. Run `npm run typecheck` **and** `npx expo export --platform android --output-dir "$TEMP/wondr-export-p1"`.
4. If the export fails with `Unable to resolve "@/navigation/AppNavigator"`:
   - add `"experiments": { "tsconfigPaths": true }` inside `"expo"` in `app.json` and run the export again.
   - If it still fails: revert steps 1, 2 and 4, and **use relative imports for the whole refactor** instead of `@/` (everything else in this plan stays the same). Report this in the final report.

**Done when:** typecheck and export pass with the alias (or the fallback was applied). Commit.

### Phase 2: `lib/` and `shared/` (rows 4–5, 7, 31–45, plus split of row 6 and row 45)
1. Create folders and `git mv` rows 4, 5, 7, 31–45.
2. Do the row 6 envelope split: create `src/lib/http/types.ts`, remove the three envelope types from `src/services/api/types.ts` (the file itself moves in Phase 3).
3. Do the row 45 split (section 4.2), creating `src/features/card/types.ts`.
4. Apply the row 42/43 `require` edits.
5. Fix every import that pointed to a moved file. Find them with:
   ```
   git grep -nE "constants/(Colors|Fonts|Images)|styles/GlobalStyle|components/(common|presentation)/(Button|BottomSheetModal|PinInput|Brand|CarouselDots|PartnerMarks|ShortcutGrid|WondrIcon)|hooks/(useScreenStyles|useBiometricAuth)|config/env|api/httpClient|device/deviceId|(\.\./)+types'" -- src App.tsx
   ```
   Imports of the card-only types (`CardFlow`, `SheetStep`, `PinStage`) in `cardSettingsScreen` now come from `@/features/card/types` (temporary deep path; it becomes `../../types` in Phase 4). Imports of `ScreenName` in `AppNavigator` now come from the `ScreenNames` file.
6. Remove now-empty folders: `src/components/common`, `src/hooks`, `src/styles`, `src/types`, `src/config`, `src/services/device`.

**Done when:** typecheck passes and the grep above returns no line that still uses an old path. Commit.

### Phase 3: `features/call/` (rows 6, 8–22)
1. `git mv` rows 6, 8–22.
2. Fix imports **inside** the feature with relative paths (e.g. `callController.ts` → `../api/callApi`, `../types`, `./mediaEngine`), and imports to `lib`/`shared` with `@/`.
3. Create `src/features/call/index.ts` (section 5).
4. Fix consumers outside the feature to use the barrel:
   - `App.tsx`: `CallProvider` from `@/features/call`
   - `AppNavigator.tsx`: `useCall`, `CallScreen`, `CallWaitingScreen` from `@/features/call`
   - `supportScreen/index.tsx`: `useCall`, `GuestCallSheet`, `type GuestCallForm` from `@/features/call`
5. Remove empty folders `src/services`, `src/context`, `src/components/call`.

**Done when:** typecheck passes; `git grep -nE "services/|context/CallContext|components/call|CallReasons" -- src App.tsx` returns nothing outside `src/features/call/`. Commit.

### Phase 4: `features/card/` (rows 23–26)
1. `git mv` rows 23–26.
2. In `cardSettingsScreen/index.tsx`: `DigitalCard`, `MenuRow` → `../../components/...`; `cardInfo` → `../../cardInfo`; card types → `../../types`; `CardIntent`, `CardStatus` → `@/shared/types`.
3. `DigitalCard.tsx`: `cardInfo`, `formatCardNumber` → `../cardInfo`.
4. Create `src/features/card/index.ts`; `AppNavigator` imports `CardSettingsScreen` from `@/features/card`.
5. Remove `src/components/presentation` and `src/components` if empty.

**Done when:** typecheck passes. Commit.

### Phase 5: `auth`, `home`, `support`, `splash` (rows 27–30)
1. `git mv` the four screen folders.
2. Fix their imports (`./styles` stays; everything else via `@/shared/...` or `@/features/call`).
3. Create the four barrels; `AppNavigator` imports `LoginScreen`, `HomeScreen`, `SupportScreen`, `SplashScreen` from them.
4. Remove `src/screens`.

**Done when:** typecheck passes. Commit.

### Phase 6: `app/` (rows 1–3)
1. `git mv App.tsx src/app/App.tsx`, `git mv src/navigation/AppNavigator.tsx src/app/navigation/AppNavigator.tsx`, `git mv src/constants/ScreenNames.ts src/app/navigation/screens.ts`.
2. `index.ts`: `import App from './App';` → `import App from './src/app/App';`. Nothing else in `index.ts` changes (keep `registerGlobals()` order).
3. `App.tsx`: `import AppNavigator from './navigation/AppNavigator';`.
4. `AppNavigator.tsx`: `screens` and `type ScreenName` from `./screens`.
5. Remove `src/constants` and `src/navigation`.
6. `ls src` must show only `app assets features lib shared`.

**Done when:** typecheck passes **and** `npx expo export --platform android --output-dir "$TEMP/wondr-export-p6"` passes. Commit.

### Phase 7: Docs
1. `README.md`: replace the "Struktur proyek" tree with the tree from section 2 (Indonesian comments, same style as now), and add the rules of section 3.1/3.3 as 3–4 short bullets. Update the `src/config/env.ts` link to `src/lib/config/env.ts`.
2. `execution_plans/feat_voip/voip_GUEST_execution_plan.md`: **do not rewrite** it. Insert, right under the heading `## 3. Target architecture`, a note:
   > **Paths changed on 2026-12-09** by `execution_plans/refactor/folder_restructure_execution_plan.md`. Map old paths with its section 4.1 table (e.g. `src/services/call/callController.ts` → `src/features/call/services/callController.ts`). Part B must use the new paths.

**Done when:** docs updated. Commit.

## 7. Verification

**Static**
| # | Check | Expected |
|---|---|---|
| 1 | `npm run typecheck` | 0 errors |
| 2 | `npx expo export --platform android --output-dir "$TEMP/wondr-export-final"` | succeeds |
| 3 | `ls src` | `app assets features lib shared` only |
| 4 | `git grep -nE "from '\.\./\.\./\.\./" -- src` | no results (deep relative imports should be `@/`) |
| 5 | `git grep -nE "@/features/[a-z]+/" -- src` | no results (outside a feature only the barrel `@/features/<x>` is used; inside a feature, relative paths) |
| 6 | `git grep -nE "@/(features|app|lib)" -- src/shared` and `git grep -nE "@/(features|app|shared)" -- src/lib` | no results |
| 7 | `git ls-files src App.tsx \| wc -l` vs `files-before.txt` | new count = old count + 8 (6 barrels + `lib/http/types.ts` + `features/card/types.ts`) |
| 8 | `git log --follow --oneline src/features/call/services/callController.ts` | shows the old VoIP commits (history kept) |

**On device** (Android dev build; see README for `adb reverse tcp:8081 tcp:8081`)
1. `npm run start:dev -- --clear` (clear the Metro cache because paths changed), open the app.
2. Splash → Login: fonts and all images render (checks the asset `require` change).
3. Login (biometric) → Home renders the shortcut grid and promo.
4. Login → Bantuan → "Blokir kartu di wondr" → Card Settings opens; block/unblock and Ganti PIN sheets work.
5. Bantuan → "Telepon bebas pulsa" → form → waiting screen "Menunggu…"; Batalkan works; Kembali returns to Bantuan.
6. Metro log shows no `Require cycle:` warnings for files under `src/`.

## 8. Known tricky spots

| Where | Problem | Fix |
|---|---|---|
| `fonts.ts`, `images.ts` | `require` paths are relative to the file and break silently at runtime (white screen / missing image), not at typecheck | Phase 2 step 4; verify on device step 2 |
| Barrels | A file inside a feature importing its own `index.ts` creates a require cycle | Inside a feature, always use relative paths to the real file |
| Default → named exports | Barrels re-export defaults as named | Consumers outside the feature use `import { X } from '@/features/...'`; files inside keep `import X from './...'` |
| Windows | Git on Windows can miss case-only renames | Every rename here also changes the folder, so it is not case-only; still always use `git mv` |
| Metro cache | Old paths can stay cached | Start with `--clear` after the refactor |
| `expo export` output | Writes a bundle folder | Always use `--output-dir` under `$TEMP`; never commit it |

## 9. Commits (branch `refactor/folder-structure`)
1. `chore(refactor): add @/ path alias`
2. `refactor: move infra to lib/ and shared code to shared/`
3. `refactor: move call feature to features/call`
4. `refactor: move card feature to features/card`
5. `refactor: move auth, home, support and splash screens to features/`
6. `refactor: move App and navigation to app/`
7. `docs: update project structure`

## 10. Final report to the user
- Phases completed and commit hashes.
- Whether the `@/` alias worked, or the relative-import fallback was used (and why).
- Results of section 7, check by check (pass / fail / not run).
- Any file found that was not in the mapping table.
- Anything odd you noticed but did not change (rule 0.1).
