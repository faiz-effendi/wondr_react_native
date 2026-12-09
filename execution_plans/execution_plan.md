# Execution Plan: Migrate wondr_react_native from JavaScript to TypeScript

> **Audience:** an AI coding agent working in this repository. Follow the phases in order. Each phase lists exact files, exact changes, and a "Done when" check. If a step conflicts with what you find in the code, stop and report the conflict. Do not improvise.

## 0. Goal and hard rules

**Goal.** Convert every JavaScript source file in this Expo project to TypeScript with `strict: true` and **zero type errors**. Runtime behaviour, UI, and text must not change.

**Extension rule (mandatory):**

| File contains JSX (returns `<...>` elements)? | New extension |
|---|---|
| Yes: components, screens, navigator, `App` | `.tsx` |
| No: constants, hooks, `styles.js` files, global styles, entry `index` | `.ts` |

All six `src/screens/*/styles.js` files contain **no JSX**. They only export `createStyles = u => StyleSheet.create({...})`, so they become `.ts`.

**Hard rules. Do not break these:**
1. **No behaviour changes.** Do not change logic, UI text (Indonesian strings stay exactly as they are), style values, colours, layout, timing constants, or component structure. Only add types, rename files, and make the minimal restructuring that types require. The allowed restructurings are listed in this document.
2. **No `any`.** This includes explicit `any`, `as any`, and `@ts-ignore` / `@ts-expect-error` / `@ts-nocheck`. The only casts allowed are `as ImageSourcePropType` / `as FontSource` on `require()` asset calls and `as const` on literal objects.
3. **No non-null assertions (`!`)** unless this document shows one. Use optional chaining or narrowing instead.
4. **Imports stay extensionless.** For example, `import Button from '../common/Button'`. Never write `.ts`/`.tsx`/`.js` in import paths.
5. **Use `import type { ... }`** for imports that are only types.
6. **Prop types:** declare `interface <ComponentName>Props` directly above each component. Do not use `React.FC`. Write components as `function X({ ... }: XProps)`. Keep default parameter values where they already exist.
7. **Do not add libraries** other than `typescript` and `@types/react`. Do not add PropTypes, ESLint, Prettier, path aliases, or a test framework.
8. **Do not reformat code.** Keep the existing quote style, line wrapping, and ordering. Diffs should contain only type annotations and renames.
9. After every phase, run `npx tsc --noEmit`. **Do not start the next phase until it passes.**

**Stop and ask the user if:**
- `git status` shows uncommitted changes that you did not make, before you start (see Phase 0).
- A type error can only be fixed by changing runtime behaviour.
- `npx expo install` fails or proposes versions outside Expo SDK 58.
- Any file in the repo does not match the inventory in section 2.

## 1. Project facts (verified before writing this plan)

| Item | Value |
|---|---|
| Framework | Expo SDK `~58.1.0`, React Native `0.88.1`, React `19.3.0` |
| Entry | `package.json` → `"main": "index.js"`; `index.js` calls `registerRootComponent(App)` |
| Navigation | No library. Screen state lives in `src/navigation/AppNavigator.js`; names come from `src/constants/ScreenNames.js` |
| Styling pattern | Each screen has `styles.js` exporting `createStyles(u)`. Screens call `useScreenStyles(createStyles)`, which returns `{ width, height, unit, styles }` (`src/hooks/useScreenStyles.js`) |
| Module system | 100% ES modules. No `module.exports`, PropTypes, or JSDoc types |
| Assets | `require()` is used only in `src/constants/Images.js` (PNG) and `src/constants/Fonts.js` (TTF) |
| TS tooling | **None installed.** No `typescript`, no `@types/react`, no `tsconfig.json`, no `babel.config.js` (Expo's default Babel preset already supports TS) |
| Base tsconfig | `node_modules/expo/tsconfig.base.json` exists. It sets `allowJs: true`, `jsx: react-jsx`, `lib: [DOM, ESNext]`, `moduleResolution: bundler`, `noEmit`, `skipLibCheck`, and **does not enable strict** |
| `require` typing | Comes from `expo/types` (`node_modules/expo/types/metro-require.d.ts`). It must be referenced through `expo-env.d.ts`, or `require` will not resolve |
| `__DEV__` typing | Declared in `node_modules/react-native/src/types/globals.d.ts`. No action needed |
| `.gitignore` | `node_modules/ .expo/ dist/ .npm-cache/ android/ ios/` |

## 2. File inventory and target names (33 files plus 1 new)

| # | Current file | Target | Notes |
|---|---|---|---|
| 1 | `index.js` | `index.ts` | Update `package.json` `main` |
| 2 | `App.js` | `App.tsx` | No props |
| 3 | `src/constants/Colors.js` | `.ts` | Leave as inferred `string` values. **Do not** add `as const` |
| 4 | `src/constants/Fonts.js` | `.ts` | `font` → `as const`; type `fontAssets` |
| 5 | `src/constants/Images.js` | `.ts` | Cast every `require()` to `ImageSourcePropType` |
| 6 | `src/constants/ScreenNames.js` | `.ts` | `as const` |
| 7 | `src/constants/CardInfo.js` | `.ts` | Type `formatCardNumber` |
| 8 | `src/types/index.ts` | **NEW** `.ts` | Shared types (section 4) |
| 9 | `src/styles/GlobalStyle.js` | `.ts` | Rename only |
| 10 | `src/hooks/useScreenStyles.js` | `.ts` | Make generic |
| 11 | `src/hooks/useBiometricAuth.js` | `.ts` | Type the error map and the result |
| 12–17 | `src/screens/{splashScreen,loginScreen,homeScreen,supportScreen,callScreen,cardSettingsScreen}/styles.js` | `styles.ts` | Type `u: number`; export `Styles` type |
| 18 | `src/components/common/Button.js` | `.tsx` | |
| 19 | `src/components/common/BottomSheetModal.js` | `.tsx` | Refs, timer, Animated |
| 20 | `src/components/common/PinInput.js` | `.tsx` | `TextInput` ref |
| 21 | `src/components/presentation/Brand.js` | `.tsx` | |
| 22 | `src/components/presentation/CarouselDots.js` | `.tsx` | |
| 23 | `src/components/presentation/DigitalCard.js` | `.tsx` | `status: CardStatus` |
| 24 | `src/components/presentation/MenuRow.js` | `.tsx` | `icon: IconName` |
| 25 | `src/components/presentation/PartnerMarks.js` | `.tsx` | |
| 26 | `src/components/presentation/ShortcutGrid.js` | `.tsx` | `items: Shortcut[]` |
| 27 | `src/components/presentation/WondrIcon.js` | `.tsx` | Icon-name narrowing |
| 28–33 | `src/screens/*/index.js` (6 screens) | `index.tsx` | |
| 34 | `src/navigation/AppNavigator.js` | `.tsx` | Union state |

Not in scope: anything under `node_modules/`, `.expo/`, `dist/`, `.npm-cache/`, `.idea/`, and `src/assets/` (binary files).

## 3. Migration strategy

- **One branch:** `chore/typescript-migration`.
- **Leaf-first order:** constants → types → hooks/styles → components → screens → navigator/App/entry. During the migration `allowJs` stays `true`, so converted `.ts` files can import files that are still `.js`, and vice versa. Phase 6 turns `allowJs` off.
- **Renames:** keep git history.
  - For files git already tracks, use `git mv old new`.
  - For untracked files, use a normal rename (`mv` / `Move-Item`). Check with `git ls-files --error-unmatch <path>`: exit code 0 means tracked.
  - Some files are currently untracked: `BottomSheetModal`, `PinInput`, `DigitalCard`, `MenuRow`, `CardInfo`, `useBiometricAuth`, and `cardSettingsScreen/*`.
- **Commits:** one commit per phase (section 8). Never mix a rename with unrelated changes.

## 4. Shared type definitions (`src/types/index.ts`)

Create this file in Phase 1 **after** `ScreenNames.ts` and `Images.ts` exist. Content:

```ts
import type { ComponentProps } from 'react';
import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { images } from '../constants/Images';
import type { screens } from '../constants/ScreenNames';

/** Every value of the `screens` constant: 'splash' | 'login' | ... */
export type ScreenName = (typeof screens)[keyof typeof screens];

export type CardStatus = 'active' | 'blocked';
/** Why the user opened Card Settings from the Support screen. */
export type CardIntent = 'block' | 'changePin';
/** Flow running inside the Card Settings bottom sheet. */
export type CardFlow = CardIntent | 'unblock';
export type SheetStep = 'form' | 'verify' | 'processing' | 'success';
export type PinStage = 'new' | 'confirm';

/** Glyph names accepted by MaterialCommunityIcons. */
export type MciGlyphName = ComponentProps<typeof MaterialCommunityIcons>['name'];
/** Names drawn with a PNG from `images.icons` (includes 'pay-and-buy'). */
export type ArtworkIconName = keyof typeof images.icons;
/** Names that WondrIcon renders with a custom branch. */
export type CustomIconName = 'tapcash' | 'qris' | 'qris-scan';
export type IconName = MciGlyphName | ArtworkIconName | CustomIconName;

/** Item of a shortcut grid / complaint list. */
export interface Shortcut {
  label: string;
  icon: IconName;
  color?: string;
  intent?: CardIntent;
}
```

If `ComponentProps<typeof MaterialCommunityIcons>['name']` resolves to `string` instead of a literal union, use `keyof typeof MaterialCommunityIcons.glyphMap` instead. Check this by hovering the type, or by temporarily assigning `'not-a-real-icon'` and confirming that tsc errors. Remove the temporary line afterwards.

## 5. Phases

### Phase 0: Setup tooling

1. Run `git status`. If there are uncommitted changes you did not make, **stop and ask the user** whether to commit them first. Otherwise run `git switch -c chore/typescript-migration`.
2. Run `npx expo install typescript @types/react`. Both land in `devDependencies` with SDK-compatible versions. Do not edit the versions by hand.
3. Create `tsconfig.json` in the root:
   ```json
   {
     "extends": "expo/tsconfig.base",
     "compilerOptions": {
       "strict": true,
       "allowJs": true,
       "noFallthroughCasesInSwitch": true,
       "forceConsistentCasingInFileNames": true
     },
     "include": ["**/*.ts", "**/*.tsx", "expo-env.d.ts"],
     "exclude": ["node_modules", "dist", ".expo", ".npm-cache", "android", "ios"]
   }
   ```
4. Create `expo-env.d.ts` in the root:
   ```ts
   /// <reference types="expo/types" />
   ```
   If Expo CLI later adds `expo-env.d.ts` to `.gitignore` automatically, leave that change in place.
5. Add a script to `package.json`: `"typecheck": "tsc --noEmit"`. Do not change the other scripts.
6. Run `npm run typecheck`. It should pass trivially, because no `.ts` files exist yet. Then run `npx expo start --web` and confirm that the app still boots. Stop the server afterwards.

**Done when:** deps are installed, `tsconfig.json` and `expo-env.d.ts` exist, `npm run typecheck` exits 0, and the app boots unchanged.

### Phase 1: Constants and shared types (`.ts`)

**`src/constants/ScreenNames.ts`:** add `as const` after the object. Nothing else.

**`src/constants/Colors.ts`:** rename only. Do not add `as const`, so that `color?: string` props and style values keep working.

**`src/constants/Fonts.ts`:**
```ts
import type { FontSource } from 'expo-font';

export const font = {
  regular: 'WondrRegular',
  demi: 'WondrDemi',
  bold: 'WondrBold',
} as const;

export const fontAssets: Record<string, FontSource> = {
  [font.regular]: require('../assets/fonts/TT-Interphases-Regular.ttf') as FontSource,
  ...same for demi and bold
};
```
If `FontSource` is not exported by this version of `expo-font`, use `type FontSource = Parameters<typeof useFonts>[0][string]`, or remove the annotation and rely on `useFonts` accepting the inferred object. Pick whichever passes tsc without `any`.

**`src/constants/Images.ts`:** add `import type { ImageSourcePropType } from 'react-native';` and append `as ImageSourcePropType` to **every** `require(...)`. That is 16 top-level entries plus 10 in `icons`. Keep the keys exactly as they are; `ArtworkIconName` is derived from them.

**`src/constants/CardInfo.ts`:** annotate `formatCardNumber(number: string, masked = true): string`. Leave `cardInfo` inferred.

**`src/styles/GlobalStyle.ts`:** rename only.

**`src/types/index.ts`:** create it as described in section 4.

**Done when:** `npm run typecheck` exits 0 and `npx expo start --web` still boots.

### Phase 2: Hooks and style factories (`.ts`)

**`src/hooks/useScreenStyles.ts`:** make the hook generic so that each screen gets its exact style keys:
```ts
export interface ScreenStyles<T> { width: number; height: number; unit: number; styles: T }

export default function useScreenStyles<T>(createStyles: (u: number) => T): ScreenStyles<T> {
  // body unchanged
}
```

**`src/hooks/useBiometricAuth.ts`:**
- `import type { LocalAuthenticationError } from 'expo-local-authentication';`. The type exists in `expo-local-authentication/build/LocalAuthentication.types.d.ts`.
- `const errorMessages: Partial<Record<LocalAuthenticationError, string>> = { ... }`
- `const silentErrors: LocalAuthenticationError[] = [ ... ]`
- `function confirmSimulation(promptMessage: string): Promise<boolean>`. Type the promise as `new Promise<boolean>(resolve => ...)`.
- Add:
  ```ts
  interface AuthenticateOptions { promptMessage?: string }
  export interface BiometricAuth {
    authenticate: (options?: AuthenticateOptions) => Promise<boolean>;
    authenticating: boolean;
    error: string;
    clearError: () => void;
  }
  ```
  Annotate the hook's return as `BiometricAuth` and the callback parameter as `({ promptMessage = 'Verifikasi sidik jari' }: AuthenticateOptions = {})`.
- `useRef(false)` and `useState('')` need no annotation.
- `result.error` is accessible after `if (result.success) return true;` because the result type is a discriminated union. Do not cast it.

**Six `src/screens/*/styles.ts` files.** In each one:
```ts
export const createStyles = (u: number) => StyleSheet.create({ ...unchanged... });
export type Styles = ReturnType<typeof createStyles>;
```
- `loginScreen/styles.ts`: the module-level `const mono = Platform.select({...})` stays as it is.
- `supportScreen/styles.ts`: leave the unused `seeAll` style and the double quotes alone.
- If tsc complains about a style value, such as a percentage string or `fontVariant`, the value has probably been moved out of `StyleSheet.create`. Add `as const` to that literal; do not change the value.

**Done when:** `npm run typecheck` exits 0.

### Phase 3: Components (`.tsx`)

General pattern:
```tsx
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

interface ButtonProps {
  children?: ReactNode;
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export default function Button({ children, onPress = noop, label, style }: ButtonProps) { ... }
```

Props to declare for each component. Read every call site; if a call site disagrees with this table, widen the type to match the call site, then note it in your report.

| Component | Props |
|---|---|
| `common/Button` | `children?: ReactNode; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>`. Callers pass `onPress={undefined}` on purpose, and that is valid |
| `common/BottomSheetModal` | `visible: boolean; onClose: () => void; dismissable?: boolean; children?: ReactNode` |
| `common/PinInput` | `value: string; onChange: (value: string) => void; error?: string; autoFocus?: boolean; label?: string` |
| `presentation/Brand` | `light?: boolean; width: number` |
| `presentation/CarouselDots` | `count: number; unit: number; active?: number; small?: boolean` |
| `presentation/DigitalCard` | `status: CardStatus` |
| `presentation/MenuRow` | `icon: IconName; iconColor: string; title: string; description: string; onPress: () => void; disabled?: boolean; highlighted?: boolean` |
| `presentation/PartnerMarks` | `unit: number; light?: boolean` |
| `presentation/ShortcutGrid` | `items: Shortcut[]`. Its internal `createStyles` becomes `(u: number) => StyleSheet.create(...)` |
| `presentation/WondrIcon` | `name: IconName; size: number; color?: string`. Internal `Qris` takes `{ size: number; color: string }` |

Specific instructions:
- **`BottomSheetModal.tsx`**
  - The internal `createStyles` gets `(u: number)`.
  - Use `const rootRef = useRef<View>(null);` and `let timer: ReturnType<typeof setTimeout> | undefined;`.
  - `Animated.Value`, the Keyboard listener event, and `measureInWindow` callback arguments are inferred. Do not annotate them unless tsc asks.
  - `return undefined;` inside the effect is fine.
- **`PinInput.tsx`:** `useRef<TextInput>(null)`. Calls to `.focus()` must use `?.`. If the existing code calls `inputRef.current.focus()`, change it to `inputRef.current?.focus()`. This is the only allowed runtime-adjacent edit, and the behaviour is identical.
- **`MenuRow.tsx`:** the `Animated.Value` ref and `useRef(false)` are inferred.
- **`WondrIcon.tsx`** is the only allowed logic restructuring. Replace the untyped lookup `images.icons[name]` with a type guard. The render order stays the same: artwork → tapcash → qris → qris-scan → MCI glyph.
  ```tsx
  import type { ArtworkIconName, IconName } from '../../types';

  function isArtworkIcon(name: IconName): name is ArtworkIconName {
    return name in images.icons;
  }

  export default function WondrIcon({ name, size, color = colors.ink }: WondrIconProps) {
    if (isArtworkIcon(name)) {
      return <Image resizeMode="contain" source={images.icons[name]} style={{ width: size, height: size }} />;
    }
    if (name === 'tapcash') { ...unchanged... }
    if (name === 'qris') return <Qris size={size} color={color} />;
    if (name === 'qris-scan') { ...unchanged... }
    return <MaterialCommunityIcons name={name} size={size} color={color} />;
  }
  ```
  After the three custom checks, `name` must narrow to an MCI glyph. If tsc still rejects the final line, check `CustomIconName` and `ArtworkIconName`. **Do not cast.**

**Done when:** `npm run typecheck` exits 0 and every component file is `.tsx`.

### Phase 4: Screens (`.tsx`)

Rules for all screens:
- `const { unit, styles } = useScreenStyles(createStyles);` needs no annotation; the generic infers it.
- Internal sub-components that receive `styles` type it as `styles: Styles`, imported with `import type { Styles } from './styles';`.
- Module-level data arrays that hold icons **must** be annotated with `Shortcut[]`. Otherwise `icon` widens to `string` and fails against `IconName`.

| Screen | Props | Notes |
|---|---|---|
| `splashScreen` | none | Rename + nothing else expected |
| `loginScreen` | `onLogin: () => void; onHelp: () => void` | Annotate the data array at the top of the file (around lines 16–21) as `Shortcut[]`. Internal `Promo` takes `{ unit: number; styles: Styles }`. `handleLogin` is async; passing it to `onPress` is fine |
| `homeScreen` | none | `const shortcuts: Shortcut[] = [...]` ('See All' has no `color`, which is fine). `dimensions` is inferred as `string[]`. Internal components: `DashboardHeader { top: number; unit: number; styles: Styles }`, `SectionHeading { title: string; action?: string; styles: Styles }` (check the call sites for `action`'s type), and `AccountSection` / `PromoSection` / `TopUps` `{ unit: number; styles: Styles }`. Check each sub-component's destructured params and type exactly what it uses |
| `supportScreen` | `onBack: () => void; onCall: () => void; onOpenCardSettings: (intent: CardIntent) => void` | `const popularComplaints: Shortcut[] = [...]`. `async function handleCardService(intent: CardIntent)`. At the call site the item's `intent` is optional, so keep the existing guard. If the existing code calls `handleCardService(item.intent)` only when `item.intent` is truthy, narrowing works. If it does not, call `item.intent && handleCardService(item.intent)` **only if that is already the behaviour**; otherwise report it |
| `callScreen` | `onEndCall: () => void` | `useState(Date.now)` infers `number`. The `AppState` listener parameter is inferred as `AppStateStatus`. Pressable style callbacks are inferred |
| `cardSettingsScreen` | see below | Most union state lives here |

**`cardSettingsScreen/index.tsx`:**
```tsx
import type { CardFlow, CardIntent, CardStatus, PinStage, SheetStep } from '../../types';
import type { Styles } from './styles';

type SheetButtonVariant = 'primary' | 'secondary' | 'danger';

interface SheetButtonProps {
  label: string;
  onPress: () => void;
  variant?: SheetButtonVariant;
  disabled?: boolean;
  styles: Styles;
}

interface CardSettingsScreenProps {
  intent: CardIntent | null;
  cardStatus: CardStatus;
  onBlocked: () => void;
  onUnblocked: () => void;
  onBack: () => void;
}
```
- `function validatePin(pin: string): string`
- State:
  - `useState<CardIntent | null>(intent)`
  - `useState<CardFlow | null>(null)`
  - `useState<SheetStep>('form')`
  - `useState<PinStage>('new')`
  - the remaining state values are inferred.
- Keep the existing comments that list the union values, or delete them now that the types document the same thing. Deleting them is allowed.
- `function openFlow(next: CardFlow)`
- `styles[variant]` works because `primary`, `secondary`, and `danger` are keys of `Styles`. If tsc disagrees, open `styles.ts` and confirm the keys. Do not cast.
- `statusRef = useRef({ onBlocked, onUnblocked })` is inferred.
- `(isConfirmStage ? setConfirmPin : setPin)(value)` type-checks as it is.
- `onChange={value => ...}`: `value` is inferred from `PinInputProps`.

**Done when:** `npm run typecheck` exits 0 and all six `index` files are `.tsx`.

### Phase 5: Navigator, App, entry

**`src/navigation/AppNavigator.tsx`:**
```tsx
import type { CardIntent, CardStatus, ScreenName } from '../types';

const backHandledScreens: ScreenName[] = [screens.home, screens.support, screens.call, screens.cardSettings];

export default function AppNavigator() {
  const [screen, setScreen] = useState<ScreenName>(screens.splash);
  const [cardStatus, setCardStatus] = useState<CardStatus>('active');
  const [cardIntent, setCardIntent] = useState<CardIntent | null>(null);
  ...
  if (Platform.OS !== 'android' || !backHandledScreens.includes(screen)) return;
```
Moving the array literal into the module-level `backHandledScreens` is required, because `.includes()` on a narrower literal array rejects the wider `ScreenName`. Keep the order of the elements. The `onOpenCardSettings={intent => ...}` parameter is inferred from `SupportScreenProps`.

**`App.tsx`:** rename only.

**`index.ts`:** rename only (`registerRootComponent(App)`). Then update `package.json` → `"main": "index.ts"`.

**Done when:** `npm run typecheck` exits 0, `npx expo start --web` boots and reaches the login screen, and no `.js` file remains outside `node_modules`/`.expo`/`dist`/`.npm-cache` except tooling configs. There are currently none.

### Phase 6: Hardening

1. In `tsconfig.json` set `"allowJs": false`. It has to be set explicitly, because the Expo base sets it to `true`.
2. Run `npm run typecheck`. It must exit 0.
3. Search and confirm **zero** matches in `src/`, `App.tsx`, and `index.ts` for:
   - `: any`, `as any`, `<any>`
   - `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`
4. Confirm that no `.js`/`.jsx` files remain in `src/` or the root (except configs that may exist later): `git ls-files "*.js" "*.jsx"` should list nothing.
5. Update `README.md`. Mention that the project uses TypeScript, the `.ts`/`.tsx` rule, and `npm run typecheck`. Change any file paths in the README that still say `.js`. Do not rewrite the other sections.

**Done when:** all checks pass.

## 6. Verification (run after Phase 6)

**Static:** `npm run typecheck` exits 0.

**Runtime:** run `npx expo start`. Test on the **web** target (`w`), and on **Android** (Expo Go on a device or emulator) if one is available. If no Android device is available, say so in your report. Do not claim Android was tested.

Regression checklist. Every row must behave exactly as before the migration:

| # | Scenario | Expected |
|---|---|---|
| 1 | Cold start | Splash for ~1.3 s, then Login |
| 2 | Login → tap Login | Biometric prompt (web: simulation confirm dialog); success → Home |
| 3 | Login → cancel the biometric prompt | Stays on Login, no error |
| 4 | Home renders | Header, shortcut grid icons (PNG artwork + TapCash + MCI glyphs), carousels, partner marks |
| 5 | Login → Help → Support | Support screen with complaint shortcuts and icons |
| 6 | Support → call | Call screen, timer running; end call → back to Support |
| 7 | Support → "Blokir kartu di wondr" → biometric OK | Card Settings, "Blokir Kartu" row highlighted |
| 8 | Card Settings → Ganti PIN → `123456` | Error "PIN tidak boleh berurutan." |
| 9 | Ganti PIN with a valid PIN + mismatched confirmation | Error "PIN tidak sama. Coba lagi." |
| 10 | Ganti PIN valid → confirm → processing → success | Success sheet, then "Selesai" closes it |
| 11 | Blokir → Ya, blokir | Card shows blocked; Ganti PIN disabled; menu becomes "Buka Blokir Kartu" |
| 12 | Buka blokir | Card active again |
| 13 | Android back on Card Settings | Back to Home. On Call it shows the confirm alert; on Home/Support it goes to Login |
| 14 | Bottom sheet + keyboard (PIN input) | Sheet stays above the keyboard |

## 7. Known tricky spots (quick reference)

| Where | Problem | Fix |
|---|---|---|
| `WondrIcon` `images.icons[name]` | Indexing with an arbitrary string | `isArtworkIcon` type guard (Phase 3) |
| Data arrays in home/login/support | `icon` widens to `string` | Annotate as `Shortcut[]` |
| `AppNavigator` `[...].includes(screen)` | Literal array vs `ScreenName` | Module-level `backHandledScreens: ScreenName[]` |
| `cardSettingsScreen` `styles[variant]` | Dynamic key | `variant: 'primary' \| 'secondary' \| 'danger'` |
| `useBiometricAuth` `errorMessages[result.error]` | Indexing a partial map | `Partial<Record<LocalAuthenticationError, string>>` |
| `require()` assets | Returns `any` | Cast to `ImageSourcePropType` / `FontSource` |
| `require` not found | Missing Metro typings | `expo-env.d.ts` referencing `expo/types` |
| `useRef(null)` for `View`/`TextInput` | `null` type only | `useRef<View>(null)` / `useRef<TextInput>(null)` |
| `let timer` in BottomSheetModal | Implicit any | `ReturnType<typeof setTimeout> \| undefined` |
| Sub-components receiving `styles` | Untyped prop | `styles: Styles` from `./styles` |

## 8. Commits

Make one commit per phase, in this order:

1. `chore: set up TypeScript (tsconfig, expo-env, typecheck script)`
2. `refactor(ts): migrate constants and add shared types`
3. `refactor(ts): migrate hooks and style factories`
4. `refactor(ts): migrate components to tsx`
5. `refactor(ts): migrate screens to tsx`
6. `refactor(ts): migrate navigator, App and entry point`
7. `chore(ts): disable allowJs and update README`

Before each commit, `npm run typecheck` must pass. Do not push, and do not open a PR, unless the user asks.

## 9. Final report to the user

When you finish, report:
- The phases completed and the commits made.
- The final `npm run typecheck` result.
- Which regression rows you ran, and on which platform (web / Android). State plainly which rows were **not** run.
- Every place where a call site disagreed with this plan, and how you resolved it.
- Any file you touched beyond the renames and type annotations described here.
