# Execution Plan: copyable report number on the call-ended screen

> **Audience:** an AI coding agent (Claude Sonnet) working in this repository. Follow the steps in order. If the code differs from what this plan describes, **stop and report**; do not improvise. Verified against `main` @ `403938c` and backend `AzzBAN/wondr-call-cs-backend` @ `d6bcac2` on 2026-12-11.

## 0. Goal and scope

When CS creates a follow-up ticket for a guest call, the call-ended screen (FigCraft R08) shows the **report number** ("Nomor laporan") in its own **green, highlighted card** with a clearly visible **Salin nomor laporan** (copy) button. The card sits **above** the Durasi / Keperluan card and says that the number is important. The guest needs this number later in **Bantuan → Cek laporan**.

In scope:
- One new component, `TicketNumberCard`, on the call-ended screen only.
- Four new green color tokens.
- Add the `expo-clipboard` dependency.

Out of scope (do **not** do):
- Building the app (`expo run:android`, `npm run android:dev`, Gradle). The user builds it.
- The in-call screen, the report lookup screen, FigCraft, backend changes, persisting the ticket after leaving the screen, prefilling Cek laporan.

## 1. Facts you can rely on

| Item | Value |
|---|---|
| Where the number comes from | Socket event `ticket_created` → `{ ticketNumber: string; subject: string }` (backend `docs/realtime-api.md`). Example `TKT-20261207-0042`, max 30 chars (`LookupGuestTicketBody.ticketNumber`) |
| App type | `TicketCreatedEvent` in `src/features/call/types.ts`; stored as `CallState.ticket` (`TicketCreatedEvent \| null`) |
| When it arrives | During the call, or up to **60 s after the call ends**: `callController.ts` keeps the socket open (`WRAP_UP_SOCKET_MS = 60000`). So the card may **appear while the ended screen is already visible** |
| When it is lost | `reset()` runs when the user taps "Kembali ke Bantuan" (`AppNavigator.tsx`, `CallScreen onExit`) |
| Current display | `src/features/call/screens/callScreen/index.tsx`, ended view: `{ticket ? <InfoRow label="Nomor laporan" value={ticket.ticketNumber} selectable /> : null}` inside the `InfoCard` |
| `InfoRow.selectable` | `src/features/call/components/InfoCard.tsx`. Its only user is the line above |
| Icons | `WondrIcon` (`@/shared/components/WondrIcon`) takes any `MciGlyphName`; `ticket-confirmation-outline`, `content-copy`, `check` and `alert-circle-outline` exist |
| Styling | `useScreenStyles(createStyles)` with `u = width / 360`; tokens in `@/shared/theme/colors` (existing green: `success: '#49AD4D'`), fonts `font.regular / demi / bold` from `@/shared/theme/fonts` |
| Clipboard today | No clipboard library is installed. React Native core has no Clipboard API |

## 2. Rules

- TypeScript strict: no `any`, `as any`, `@ts-ignore`, `@ts-expect-error`, non-null `!`. Use `import type` for type-only imports. Extensionless imports.
- Inside `features/call/` use relative imports; use `@/shared/...` for shared code. Do not import the feature's own `index.ts`.
- Screens and components must not import `callController`, `signalingClient`, `mediaEngine`, `api/callApi` or `httpClient`.
- Keep the existing style of the file you edit (quotes, semicolons). Repo files use CRLF line endings; keep them.
- Never log the ticket number or anything else from call state.
- UI copy is Indonesian, exactly as written in this plan.

## 3. Steps

### Step 1: Dependency
1. Run `npx expo install expo-clipboard` (picks the version that matches SDK 58). This changes `package.json` and `package-lock.json` only.
2. Do **not** add anything to `app.json` (expo-clipboard has no config plugin) and do not run a native build.
3. Run `npm run typecheck`. Must pass.

### Step 2: Green color tokens
In `src/shared/theme/colors.ts`, after `scrim`, add (keep the file's quote style):

```ts
  // Report-number highlight (green family of `success`). successDark on successSurface ≈ 4.6:1, white on successDark ≈ 5.1:1.
  successSurface: '#EDF7EE',
  successBorder: '#A9D8AC',
  successTint: '#D3ECD4',
  successDark: '#2E7D32',
```

Do not change existing tokens.

### Step 3: `src/features/call/components/TicketNumberCard.tsx` (new)

Props: `{ ticketNumber: string; style?: StyleProp<ViewStyle> }`. Default export, like the other components in this folder.

**Design source.** The structure follows the wondr redesign cards that came from FigCraft (the "Cek laporan" hint card in `reportLookupScreen/styles.ts` → `hint`, `iconTile`: radius 20, 1 px border, icon tile with `ticket-confirmation-outline`; and `PillButton` for the button shape). The palette is **green** so the card stands out from the white info card below it.

**Layout** (all sizes × `u`). The card holds the header, the number and the button. The "important" note sits **outside**, directly below the card (Step 4).

```
┌───────────────────────────────────────────────┐
│ ┌────┐                                        │
│ │ 🎫 │  Nomor laporan             ( Penting ) │
│ └────┘                                        │
│                                               │
│ TKT-20261207-0042                             │
│                                               │
│ ┌───────────────────────────────────────────┐ │
│ │        ⧉  Salin nomor laporan             │ │
│ └───────────────────────────────────────────┘ │
└───────────────────────────────────────────────┘
 ⓘ Penting: simpan nomor ini. Kamu butuh nomor ini
   untuk cek status laporan di menu Bantuan.        ← outside the card
```

| Part | Style |
|---|---|
| Card | `padding 16`, `gap 12`, `borderRadius 20`, `borderWidth 1.5`, `borderColor colors.successBorder`, `backgroundColor colors.successSurface` |
| Header row | `flexDirection 'row'`, `alignItems 'center'`, `gap 10` |
| Icon tile | `width 40`, `height 40`, `borderRadius 14`, `backgroundColor colors.successTint`, centered; `WondrIcon name="ticket-confirmation-outline" size={22 * unit} color={colors.successDark}` |
| Label "Nomor laporan" | `flex 1`, `font.demi`, 15 / lineHeight 20, `colors.successDark` |
| Badge "Penting" | `paddingHorizontal 10`, `paddingVertical 4`, `borderRadius 12`, `backgroundColor colors.successDark`; text `font.bold` 12 / lineHeight 16, `colors.white` |
| Number | `font.bold`, 24 / lineHeight 32, `colors.ink`, `letterSpacing 0.5`, `fontVariant ['tabular-nums']`, `numberOfLines 1`, `adjustsFontSizeToFit`, `minimumFontScale 0.7`, `selectable` (long-press still works as a fallback) |
| Copy button | Full width. `Pressable`, `minHeight 44`, `borderRadius 22`, `flexDirection 'row'`, `alignItems 'center'`, `justifyContent 'center'`, `gap 8`, `paddingHorizontal 16`. Pressed: `opacity 0.75`, `transform [{ scale: 0.98 }]` (same as `PillButton`) |
| Button icon + label | Icon 20; label `font.demi` 15 / lineHeight 20. Colors per state below |

**Copy states** (`useState<'idle' | 'copied' | 'failed'>('idle')`):

| State | Button background | Border | Icon | Label | Icon + label color |
|---|---|---|---|---|---|
| idle | `colors.successDark` | none | `content-copy` | Salin nomor laporan | `colors.white` |
| copied | `colors.successDark` | none | `check` | Nomor laporan tersalin | `colors.white` |
| failed | `colors.white` | 1.5 `colors.dangerText` | `content-copy` | Gagal menyalin, coba lagi | `colors.dangerText` |

**Behaviour:**
1. On press: `const ok = await Clipboard.setStringAsync(ticketNumber)` (`import * as Clipboard from 'expo-clipboard'`), inside `try/catch`. `true` → `copied`; `false` or a thrown error → `failed`. Never log the error together with the number.
2. Go back to `idle` after **2000 ms**. Keep the timer in a `useRef`, clear it before starting a new one and in a `useEffect` cleanup on unmount.
3. Pressing again while `copied` copies again and restarts the timer (no disabled state).
4. If the `ticketNumber` prop changes, reset to `idle`.
5. Android 13+ also shows the system "Copied" toast. That is expected. Do **not** add an app toast or snackbar; the button's state change is the app's only feedback.

**Accessibility:**
- Button: `accessibilityRole="button"`, `accessibilityLabel={`Salin nomor laporan ${ticketNumber}`}`.
- After a successful copy call `AccessibilityInfo.announceForAccessibility('Nomor laporan disalin')`; after a failure `'Nomor laporan gagal disalin'`.
- Card container: `accessibilityLiveRegion="polite"` so a screen reader announces the card when it appears late (Android).
- The number `Text` keeps `selectable`; do not wrap the whole card in one accessible element (that would hide the button).

### Step 4: Use it on the call-ended screen
File: `src/features/call/screens/callScreen/index.tsx` (ended view only; do not touch the active view).

Target order inside the ended `ScrollView`:
1. `CallIllustration`
2. Title ("Panggilan selesai" / "Panggilan terputus")
3. Body text
4. **`TicketNumberCard` + important note** (only when `ticket` is set)
5. `InfoCard` with Durasi, Keperluan, Status kartu
6. `state.errorMessage` text

Changes:
1. Remove the line `{ticket ? <InfoRow label="Nomor laporan" value={ticket.ticketNumber} selectable /> : null}` from the `InfoCard`.
2. Directly **after** the body `<Text style={styles.endedBody}>…</Text>` and **before** `<InfoCard style={styles.endedInfo}>`, add:
   ```tsx
   {ticket ? (
     <>
       <TicketNumberCard ticketNumber={ticket.ticketNumber} style={styles.endedTicket} />
       <View style={styles.endedTicketNote}>
         <WondrIcon name="alert-circle-outline" size={16 * unit} color={colors.successDark} />
         <Text style={styles.endedTicketNoteText}>
           <Text style={styles.endedTicketNoteStrong}>Penting:</Text> simpan nomor ini. Kamu butuh nomor ini untuk cek status laporan di menu Bantuan.
         </Text>
       </View>
     </>
   ) : null}
   ```
3. Imports: `TicketNumberCard` from `'../../components/TicketNumberCard'`, `WondrIcon` from `'@/shared/components/WondrIcon'`, `colors` from `'@/shared/theme/colors'`.
4. In `callScreen/styles.ts`, next to `endedInfo`, add:
   - `endedTicket: { alignSelf: 'stretch', marginTop: 24 * u },`
   - `endedTicketNote: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-start', gap: 6 * u, marginTop: 8 * u, paddingHorizontal: 4 * u },`
   - `endedTicketNoteText: { flex: 1, fontFamily: font.regular, fontSize: 13 * u, lineHeight: 18 * u, color: colors.textSecondary },`
   - `endedTicketNoteStrong: { fontFamily: font.bold, color: colors.successDark },`
   - Keep `endedInfo` (`marginTop: 24 * u`): it now gives the gap between the note and the Durasi card.
5. The ended view's `ScrollView` already scrolls, so the extra card fits on small screens. Keep the footer button "Kembali ke Bantuan" unchanged.
6. Known effect: when the ticket arrives late (after the ended screen is visible), the card appears above the info card and pushes it down. That is accepted; do not add an animation.

### Step 5: Clean up `InfoRow`
`selectable` on `InfoRow` (`src/features/call/components/InfoCard.tsx`) has no users after Step 4. Remove the prop and restore the row to always be one accessible element:
`<View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>` and a plain `<Text style={...}>{value}</Text>`.
Before removing, confirm with `git grep -n "selectable" -- src/features/call` that no other `InfoRow` uses it. If one does, keep the prop and report it.

### Step 6: Docs
In `README.md`, in the part that describes the guest call flow, add one sentence (Indonesian): after the call, if CS creates a report, the ended screen shows the "Nomor laporan" in a green card with a **Salin nomor laporan** button, used in **Bantuan → Cek laporan**. Mention that `expo-clipboard` is a native module, so the dev client must be rebuilt once (`npm run android:dev`) after pulling this change.

## 4. Verification

**Static (agent runs these):**

| # | Check | Expected |
|---|---|---|
| 1 | `npm run typecheck` | 0 errors |
| 2 | `git diff --stat` | Only: `package.json`, `package-lock.json`, `colors.ts`, `TicketNumberCard.tsx` (new), `callScreen/index.tsx`, `callScreen/styles.ts`, `InfoCard.tsx`, `README.md` |
| 3 | `git grep -n "expo-clipboard" -- src` | Only `TicketNumberCard.tsx` |
| 4 | `git grep -nE "console\.(log|warn|error)" -- src/features/call/components/TicketNumberCard.tsx` | No results |

**On device (the user runs these after their own `npm run android:dev`; list them in the final report, do not run a build):**
1. Without a rebuild, opening the ended screen with a ticket would crash with "Cannot find native module 'ExpoClipboard'". That confirms the rebuild is needed; it is not a bug.
2. Make a guest call. In the agent UI (backend `mock/` or the staff app) create a ticket for the call **while it is active** → end the call → the green card is shown **above** the Durasi card, with the "Penting" badge and the note below it.
3. Create a ticket **after** the call ended but within 60 s → the card and note appear above the info card on the already visible screen.
4. Tap **Salin nomor laporan** → label "Nomor laporan tersalin" with a check for ~2 s; paste in another app (e.g. Notes) → exact number, no spaces.
5. Long-press the number → system text selection still works.
6. A call where CS creates no ticket → no card and no note; the rest of R08 unchanged.
7. The copy button is the most visible element on the screen after the title: full width, dark green with white text.
8. TalkBack: the button reads "Salin nomor laporan TKT-…", and copying announces "Nomor laporan disalin".
9. Small screen (360 dp wide) with a 30-char number → the number fits on one line (auto-shrinks), the badge does not wrap.

Note: the hosted backend `wondr-api.azzban.my.id` may still reject guest sessions without `guestName` (it ran an older version than `d6bcac2`). If calls fail with "Data yang kamu isi belum sesuai", test against a local backend (`docker compose` in the backend repo) and report it.

## 5. Commit (only if the user asks)
`feat(call): show copyable report number after the call`
End the message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## 6. Final report to the user
- Files changed, and the exact `expo-clipboard` version installed.
- Results of the static checks (pass / fail).
- A reminder that the dev client must be rebuilt before testing, and the on-device checklist from section 4.
- Anything in the code that differed from this plan.
