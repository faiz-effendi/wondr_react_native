# Execution Plan: VoIP call to Customer Service (wondr Care), guest caller first

> **Audience:** an AI coding agent (Claude Sonnet) working in this repository. **Part A** is executable: follow its phases in order. Each phase lists exact files, the changes, and a **Done when** check. **Part B** (logged-in caller) is an outline only. **Do not implement Part B** until the user asks. If something in the code or the backend conflicts with this plan, stop and report the conflict. Do not improvise.

# PART A: Guest caller (implement now)

## 0. Goal and hard rules

**Goal.** A user who is not logged in can do the following:

1. Open **Login → Bantuan → "Telepon bebas pulsa"**.
2. Enter a name, an optional phone number and a call reason.
3. Wait on a plain white **waiting screen** ("Menunggu…") that shows the queue state.
4. When a CS agent answers, land on **CallScreen** and talk with **two-way audio**: mute, speaker and hang-up work, and the screen shows live call info.

All of this uses the wondr Care backend (REST, Socket.IO signaling and the mediasoup audio server, also called the SFU).

**Hard rules:**
1. **Source-of-truth order:**
   1. OpenAPI: `https://wondr-api.azzban.my.id/docs/openapi.yaml`
   2. Backend code and `docs/realtime-api.md` in `AzzBAN/wondr-call-cs-backend`
   3. `execution_plans/voip_mobile_api_contract.md`
   4. This plan's section 2 is a verified digest of the three sources above.

   **Never** use the event payloads in the backend's `docs/api-contract.md` §5.2. They are known to be wrong (see section 7).
2. **No navigation library and no state library.** Keep the `useState` navigator in `src/navigation/AppNavigator.tsx`. Call state lives in a plain TS controller that the UI reads through a React context and `useSyncExternalStore`.
3. Use the TypeScript rules of the previous plan:
   - `strict`
   - no `any`, `as any`, `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`
   - no non-null `!`
   - extensionless imports
   - `import type` for type-only imports
   - `interface XProps` placed above `function X(...)`, and no `React.FC`
4. Follow the UI conventions:
   - Each screen has a `styles.ts` that exports `createStyles(u)` and `type Styles`, and the screen calls `useScreenStyles(createStyles)`.
   - Colors come from `src/constants/Colors.ts` and fonts from `src/constants/Fonts.ts`.
   - Reuse `Button`, `BottomSheetModal` and `WondrIcon`.
   - **All user-facing text is in Indonesian.**
5. **Never log** tokens (`token`, `callToken`), `guestPhone`, the consent `nonce` or TURN credentials. Tokens are sent only as `Authorization: Bearer …` or as the Socket.IO `auth`, never in a URL.
6. **Only add the dependencies listed in Phase 1.**
7. Do not change the behaviour of login, home, card settings or the WhatsApp link.
8. The app must **never** call staff endpoints (`/answer`, `/reject`, `/end`, `/verify`, `/cards`, `/api/staff/**`, `/api/tickets/**`, `/api/dashboard/**`, `/api/customers/**`).
9. Run `npm run typecheck` after every phase. Do not start the next phase until it passes.

**Stop and ask the user if:**
- `git status` shows uncommitted changes you did not make (apart from the known `.gitignore` change and the deleted root `execution_plan.md`).
- The Phase 0 smoke test fails, or `session.iceServers[].urls` points to `localhost`, `127.*`, `10.*`, `192.168.*` or `172.16–31.*`. A phone cannot reach those TURN relay servers.
- There is no way to get a CS agent online for end-to-end testing. No hosted agent console was found, so ask the user for the agent console URL and credentials, or how they run the backend repo's `mock/` agent console.
- The Android SDK/JDK is missing, so `npx expo run:android` cannot build. Offer EAS Build as the alternative.
- A Phase 1 dependency does not build on Expo SDK 58 / RN 0.88 (New Architecture), or `@config-plugins/react-native-webrtc` has no SDK 58 compatible release.

## 1. Project facts (verified 2026-12-08)

| Item | Value |
|---|---|
| Framework | Expo SDK `~58.1.0`, RN `0.88.1`, React `19.3.0`, TS `~6.0.3` strict; runs in **Expo Go** today; no `android/`/`ios/` (gitignored → Continuous Native Generation) |
| Entry | `index.ts` → `registerRootComponent(App)`; `App.tsx` = `SafeAreaProvider` → `AppNavigator` |
| Navigation | `useState<ScreenName>` in `src/navigation/AppNavigator.tsx`; names in `src/constants/ScreenNames.ts`; type `ScreenName` in `src/types/index.ts` |
| Guest entry today | `LoginScreen` `onHelp` → `SupportScreen`; its "Telepon bebas pulsa" button calls `onCall` (`src/screens/supportScreen/index.tsx:92`) → `CallScreen` (pure UI mock: local timer, fake mute/speaker, `onEndCall`) |
| HTTP/storage/state | None. No fetch wrapper, no AsyncStorage/SecureStore, no env config |
| Native permissions | `app.json` has none (no microphone) |
| API base URL | `https://wondr-api.azzban.my.id` (`GET /health` → `{"success":true,"data":{"status":"ok"}}`) |
| Socket.IO | same origin, `path: "/ws/signaling"` (from `session.signalingPath`) |
| Backend media | mediasoup SFU, audio only, Opus; TURN via coturn with HMAC creds; **no SDP offer/answer**, client must use `mediasoup-client` |

## 2. Backend contract digest (caller side only)

**Envelope:** success is `{ success: true, data, server_time }`. Error is `{ success: false, error: { code, message, details? }, server_time, server_message? }`. Never show `server_message` to users.

### 2.1 REST endpoints used in Part A

| Purpose | Method & path | Bearer | Body | `data` |
|---|---|---|---|---|
| Guest bootstrap | `POST /api/guest/session` | none | `{ deviceId (1..64, req), guestName (1..100, req), guestPhone? (≤20 \| null) }` | `201 { token, tokenType:"Bearer", expiresAt, callUuid }` (token: 15 min, one call only) |
| Start call | `POST /api/calls` | **guest token** | `{ callReason }`. **No `context` for guests** (that returns 400) | `201 CallerCall & { session: RealtimeSession }` |
| Queue position | `GET /api/calls/{uuid}/queue-position` | callToken | n/a | `{ status, position: number \| null }` |
| Cancel | `POST /api/calls/{uuid}/cancel` | callToken | none | `CallerCall`; only from `QUEUED`/`RINGING`, else 409 |
| Hang up | `POST /api/calls/{uuid}/hang-up` | callToken | none | `CallerCall`; only from `ONGOING`, else 409 |
| Renew session | `POST /api/calls/{uuid}/session` | callToken | none | `{ call: CallerCall, session: RealtimeSession }`; 409 if the call is finished |

- After `POST /api/calls`, use **`session.callToken`** (1 h, bound to this call and device) for all further REST and socket calls. Drop the guest token; a call can outlast it.
- `POST /api/calls` returns **409** if this device already has an active call. When that active call belongs to the same caller and device, `error.details.activeCallUuid` is set.
- Rate limits: guest session is **5 per deviceId and 30 per IP per 15 min**. A 429 response includes a `Retry-After` header.

### 2.2 Socket.IO (`io(API_BASE_URL, { path: session.signalingPath, transports: ['websocket'], auth: { token: callToken } })`)

Every client→server event uses an ack: `{ ok: true, data } | { ok: false, error: { code, message } }`. Media events only work while the call is `ONGOING`.

| Client → server | Payload | Ack `data` |
|---|---|---|
| `get_rtp_capabilities` | `{}` | `{ rtpCapabilities }` |
| `create_transport` | `{ direction: 'send' \| 'recv' }` | `{ id, iceParameters, iceCandidates, dtlsParameters }` |
| `connect_transport` | `{ transportId, dtlsParameters }` | `{}` |
| `produce` | `{ transportId, rtpParameters }` | `{ producerId }` |
| `consume` | `{ transportId, rtpCapabilities }` | `{ consumer: { id, producerId, kind:'audio', rtpParameters } \| null }`. `null` means the agent is not producing yet |
| `resume_consumer` | `{ consumerId }` | `{}` |
| `restart_ice` | `{ transportId }` | `{ iceParameters }` |
| `media_connected` | `{ candidateType: 'DIRECT' \| 'RELAY' }` | `{}` |
| `media_disconnected` | `{}` | `{}` |
| `consent` | `{ callUuid, decision: 'GIVEN' \| 'DECLINED', textVersion, nonce, deviceInfo?: string ≤200 \| null }` | `{ decision }` |

| Server → caller | Payload |
|---|---|
| `call_state` | `CallerCall`. Sent on join and on every status change. |
| `queue_position` | `{ position }`. Sent on join while `QUEUED`, and on every change. |
| `consent_prompt` | `{ textVersion, textBody, textHash, nonce }`. Sent after `ONGOING`. Declining does **not** end the call. |
| `consent_recorded` | `{ decision }` |
| `producer_ready` | `{ role: 'CALLER' \| 'AGENT' }`. Sent to the other side; retry `consume` when `role === 'AGENT'`. |
| `peer_connection` | `{ role, signaling: 'CONNECTED' \| 'DISCONNECTED', media: 'UNKNOWN' \| 'CONNECTED' \| 'DISCONNECTED' }` |
| `card_blocked` | `{ maskedNumber, blockRef, blockedAt }`. Sent if the agent blocks a card for a verified guest. |
| `ticket_created` | `{ ticketNumber, subject }`. Can arrive up to 60 s after `ENDED`. |
| `server_shutdown` | `{ reason: 'shutdown' }` |
| `connect_error` | `err.data.code` ∈ `UNAUTHORIZED \| FORBIDDEN \| NOT_FOUND \| CONFLICT \| RATE_LIMITED \| INTERNAL_ERROR` (with `retryAfterSec` for `RATE_LIMITED`) |

### 2.3 Lifecycle and timings

- Status transitions:
  - `QUEUED → RINGING | CANCELLED | MISSED`
  - `RINGING → ONGOING | QUEUED | CANCELLED`
  - `ONGOING → ENDED | FAILED`
  - The terminal statuses are `ENDED`, `MISSED`, `CANCELLED` and `FAILED`.
- **Dispatch sweep:** every 5 s.
- **Ring timeout:** 30 s, after which the call returns to `QUEUED`.
- **Queue timeout:** 180 s for `BLOCK_CARD`/`FRAUD_REPORT` and 300 s for other reasons, after which the call becomes `MISSED`.
- **Reconnect grace:** 45 s. A connection lost for longer than that makes the call `FAILED` with `endedBy SYSTEM`.
- **Socket after terminal status:** the server keeps the socket open for 60 s, then disconnects it.
- **`session.reconnect`:** `{ graceSec: 45, retryDelaysMs: [2000, 5000, 10000] }`.
- **TURN credentials:** expire after 1 h (`iceExpiresAt`).
- **Call token:** lasts 1 h and is checked only on a new socket handshake.

### 2.4 Media order (from backend `mock/shared/api.ts` + `docs/realtime-api.md` §5)
1. Send `get_rtp_capabilities`, then create the device with `new Device({ handlerName: 'ReactNative106' })` and call `device.load({ routerRtpCapabilities })`.
2. Send `create_transport` for `send`, then `device.createSendTransport({ ...ack, iceServers, iceTransportPolicy })`. Do the same for `recv`.
3. In each transport's `'connect'` handler, send `connect_transport`. In the send transport's `'produce'` handler, send `produce` and call back with `{ id: producerId }`.
4. Get the mic with `getUserMedia({ audio: { echoCancellation, noiseSuppression, autoGainControl }, video: false })`, then call `sendTransport.produce({ track })`.
5. Send `consume`. If it returns `null`, wait for `producer_ready` from `AGENT` and retry. Then call `recvTransport.consume(...)` and send `resume_consumer`. Remote audio plays automatically in react-native-webrtc.
6. When the send transport reaches `'connected'`, run `getStats()` to work out the candidate type, then send `media_connected`.

## 3. Target architecture

> **Paths changed on 2026-12-09** by `execution_plans/refactor/folder_restructure_execution_plan.md`. Map old paths with its section 4.1 table (e.g. `src/services/call/callController.ts` → `src/features/call/services/callController.ts`). Part B must use the new paths.

### 3.1 Folder and file tree

Legend: `[N]` = new file, `[M]` = modified file, `P1`–`P7` = the phase that creates or changes it. Entries with no marker already exist and are only shown for orientation.

```
wondr_react_native/
├── app.json                                   [M] P1  webrtc + secure-store plugins, mic permission (Android & iOS)
├── package.json                               [M] P1  new deps; scripts start:dev, android:dev
├── index.ts                                   [M] P1  registerGlobals() before registerRootComponent
├── App.tsx                                    [M] P5  wrap AppNavigator with <CallProvider>
├── README.md                                  [M] P1  "Development build (VoIP)" section
└── src/
    ├── config/                                (new folder)
    │   └── env.ts                             [N] P2  API_BASE_URL
    │
    ├── services/                              (new folder)
    │   ├── api/                               REST layer (fetch)
    │   │   ├── types.ts                       [N] P2  REST DTOs + enums (section 4, block 1)
    │   │   ├── httpClient.ts                  [N] P2  apiRequest<T>(), ApiError
    │   │   ├── guestApi.ts                    [N] P2  startGuestSession()
    │   │   ├── callApi.ts                     [N] P2  startCall, getQueuePosition, cancelCall, hangUpCall, renewCallSession
    │   │   └── errorMessages.ts               [N] P2  toUserMessage() → Indonesian text
    │   ├── device/
    │   │   └── deviceId.ts                    [N] P2  getDeviceId() (SecureStore)
    │   └── call/                              realtime + orchestration
    │       ├── types.ts                       [N] P3  socket event payloads, CallState (section 4, block 2)
    │       ├── signalingClient.ts             [N] P3  SignalingClient, SignalingError (socket.io)
    │       ├── micPermission.ts               [N] P4  ensureMicPermission()
    │       ├── audioRoute.ts                  [N] P4  startCallAudio, setSpeaker, stopCallAudio
    │       ├── mediaEngine.ts                 [N] P4  MediaEngine (mediasoup-client + react-native-webrtc)
    │       ├── activeCallStore.ts             [N] P5  save/load/clear active call (SecureStore)
    │       └── callController.ts              [N] P5  CallController: state store + full call lifecycle
    │
    ├── context/                               (new folder)
    │   └── CallContext.tsx                    [N] P5  CallProvider, useCall()
    │
    ├── constants/
    │   ├── CallReasons.ts                     [N] P6  callReasonOptions, callReasonLabel()
    │   ├── ScreenNames.ts                     [M] P6  + callWaiting
    │   └── CardInfo.ts, Colors.ts, Fonts.ts, Images.ts
    │
    ├── components/
    │   ├── call/                              (new folder)
    │   │   └── GuestCallSheet.tsx             [N] P6  guest form: name, phone (optional), reason
    │   ├── common/                            Button, BottomSheetModal, PinInput (reused as-is)
    │   └── presentation/                      Brand, WondrIcon, … (reused as-is)
    │
    ├── navigation/
    │   └── AppNavigator.tsx                   [M] P6  callWaiting screen, auto-navigate on ONGOING, back button
    │
    ├── screens/
    │   ├── callWaitingScreen/                 (new folder)
    │   │   ├── index.tsx                      [N] P6  plain white "Menunggu…" screen
    │   │   └── styles.ts                      [N] P6
    │   ├── callScreen/
    │   │   ├── index.tsx                      [M] P7  live call state, consent sheet, ended view
    │   │   └── styles.ts                      [M] P7  new styles (chip, banner, ended view)
    │   ├── supportScreen/
    │   │   └── index.tsx                      [M] P6  onCall → onCallStarted, opens GuestCallSheet
    │   └── splashScreen/, loginScreen/, homeScreen/, cardSettingsScreen/
    │
    ├── types/
    │   ├── index.ts                           (ScreenName updates automatically from ScreenNames.ts)
    │   └── react-native-incall-manager.d.ts   [N] P4  ONLY if the library ships no typings
    │
    └── assets/, hooks/, styles/
```

Totals: **20 new files** (19 plus the optional `.d.ts`) and **10 modified files**. `android/` and `ios/` are generated by `npx expo prebuild` and stay gitignored, so they are not listed.

### 3.2 File inventory

N = new file, M = modified file.

| # | File | N/M | Layer | Responsibility | Main exports | Phase |
|---|---|---|---|---|---|---|
| 1 | `app.json` | M | config | Webrtc & secure-store plugins, mic permission (Android + iOS) | n/a | 1 |
| 2 | `package.json` | M | config | New dependencies + scripts `start:dev`, `android:dev` | n/a | 1 |
| 3 | `index.ts` | M | entry | Call `registerGlobals()` before `registerRootComponent` | n/a | 1 |
| 4 | `README.md` | M | docs | "Development build (VoIP)" section | n/a | 1 |
| 5 | `src/config/env.ts` | N | config | Backend base URL | `API_BASE_URL` | 2 |
| 6 | `src/services/api/types.ts` | N | 4a | REST DTOs + status enums (section 4) | `CallerCall`, `RealtimeSession`, `TERMINAL_STATUSES`, … | 2 |
| 7 | `src/services/api/httpClient.ts` | N | 4a | fetch wrapper: Bearer, JSON, envelope unwrap, timeout, Retry-After | `apiRequest<T>()`, `ApiError` | 2 |
| 8 | `src/services/api/guestApi.ts` | N | 4a | `POST /api/guest/session` | `startGuestSession()` | 2 |
| 9 | `src/services/api/callApi.ts` | N | 4a | Caller call endpoints | `startCall()`, `getQueuePosition()`, `cancelCall()`, `hangUpCall()`, `renewCallSession()` | 2 |
| 10 | `src/services/api/errorMessages.ts` | N | 4a | Turn `ApiError` into Indonesian user text | `toUserMessage()` | 2 |
| 11 | `src/services/device/deviceId.ts` | N | 4c | Stable per-install device ID (SecureStore) | `getDeviceId()` | 2 |
| 12 | `src/services/call/types.ts` | N | 3/4b | Socket event payloads, `CallState`, `GuestCallForm` (section 4) | types only | 3 |
| 13 | `src/services/call/signalingClient.ts` | N | 4b | Socket.IO connect/reconnect, ack requests, typed listeners | `SignalingClient`, `SignalingError` | 3 |
| 14 | `src/services/call/micPermission.ts` | N | 4c | Android `RECORD_AUDIO` runtime permission | `ensureMicPermission()` | 4 |
| 15 | `src/services/call/audioRoute.ts` | N | 4c | In-call audio session + speaker/earpiece | `startCallAudio()`, `setSpeaker()`, `stopCallAudio()` | 4 |
| 16 | `src/types/react-native-incall-manager.d.ts` | N (only if needed) | 4c | Minimal typings if the library has none | n/a | 4 |
| 17 | `src/services/call/mediaEngine.ts` | N | 4c | mediasoup Device, send/recv transports, mic producer, agent consumer, ICE restart | `MediaEngine` | 4 |
| 18 | `src/services/call/activeCallStore.ts` | N | 4c | Persist `{uuid, callToken, expiresAt}` so the app can rejoin after a 409 | `saveActiveCall()`, `loadActiveCall()`, `clearActiveCall()` | 5 |
| 19 | `src/services/call/callController.ts` | N | 3 | Full call lifecycle, state store, renewal, polling fallback, teardown | `CallController` | 5 |
| 20 | `src/context/CallContext.tsx` | N | 2 | Provider + hook | `CallProvider`, `useCall()` | 5 |
| 21 | `App.tsx` | M | 2 | Wrap `AppNavigator` with `CallProvider` | n/a | 5 |
| 22 | `src/constants/CallReasons.ts` | N | 1 | Reason options + Indonesian labels | `callReasonOptions`, `callReasonLabel()` | 6 |
| 23 | `src/components/call/GuestCallSheet.tsx` | N | 1 | Guest form: name, phone (optional), reason | `GuestCallSheet` | 6 |
| 24 | `src/constants/ScreenNames.ts` | M | 1 | Add `callWaiting` | `screens` | 6 |
| 25 | `src/screens/supportScreen/index.tsx` | M | 1 | `onCall` becomes `onCallStarted`; opens the sheet and starts the call | n/a | 6 |
| 26 | `src/screens/callWaitingScreen/index.tsx` + `styles.ts` | N | 1 | Plain white "Menunggu…" screen, queue text, cancel/back | `CallWaitingScreen` | 6 |
| 27 | `src/navigation/AppNavigator.tsx` | M | 1 | New screen, auto-navigate on `ONGOING`, back-button handling | n/a | 6 |
| 28 | `src/screens/callScreen/index.tsx` + `styles.ts` | M | 1 | Live call state: verification chip, media status, consent, ended view | `CallScreen` | 7 |

Files **not** touched: `loginScreen`, `homeScreen`, `cardSettingsScreen`, `splashScreen`, `src/components/common/*`, `src/hooks/*`, `src/types/index.ts` (`ScreenName` follows `ScreenNames.ts` automatically).

### 3.3 Import rules

| From | May import | Must NOT import |
|---|---|---|
| Screens / components (layer 1) | `useCall()`, `call/types.ts`, `api/types.ts` (types only), constants, common components | `callController`, `signalingClient`, `mediaEngine`, `callApi`, `httpClient` |
| `CallContext.tsx` (2) | `callController`, types | API / signaling / media modules directly |
| `callController.ts` (3) | Everything in layer 4 | React, screens |
| `services/api/*` (4a) | `config/env.ts`, `api/types.ts` | signaling, media, React |
| `signalingClient.ts` (4b) | `socket.io-client`, `config/env.ts`, `call/types.ts` | REST, media, React |
| `mediaEngine.ts` (4c) | `mediasoup-client`, `react-native-webrtc`, `signalingClient` (as a parameter), types | REST, React |

### 3.4 Runtime flow (guest)

| Step | Trigger | Who acts | What happens | Screen |
|---|---|---|---|---|
| 1 | Tap "Telepon bebas pulsa" | SupportScreen | Open `GuestCallSheet` | `support` |
| 2 | Tap "Mulai panggilan" | SupportScreen → `startGuestCall(form)` | Navigate right away; `phase = starting` | `callWaiting` ("Memulai panggilan…") |
| 3 | n/a | Controller | `ensureMicPermission` → `getDeviceId` → `POST /api/guest/session` → `POST /api/calls` (guest token) | `callWaiting` |
| 4 | 201 from `/api/calls` | Controller | Keep `callToken`, drop the guest token, `saveActiveCall`, schedule renewal, connect socket | `callWaiting` |
| 5 | `call_state QUEUED` / `queue_position` | Socket → controller | Update `call` and `queuePosition` | `callWaiting` ("Posisi antrian ke-N") |
| 6 | `call_state RINGING` | Socket → controller | Update `call` | `callWaiting` ("Menghubungkan ke Customer Service…") |
| 7 | `call_state ONGOING` | Socket → controller | `answeredLocalAt`, `startCallAudio`, `media.start()` | Navigator → `call` |
| 8 | Media connected | MediaEngine → controller | `media_connected`, `mediaState = connected`, timer starts | `call` |
| 9 | `consent_prompt` | Socket → controller | Show consent sheet → `consent` event | `call` |
| 10 | Caller hangs up, or agent ends | Controller / socket | `POST hang-up` or `call_state ENDED` → `teardown()`; keep socket 60 s for `ticket_created` | `call` (ended view) |
| 11 | Tap "Kembali" | Screen → `reset()` | Disconnect, clear tokens, `phase = idle` | `support` |

### 3.5 Screen per call state

| `phase` | `call.status` | Screen shown | Main content |
|---|---|---|---|
| `starting` | n/a | `callWaiting` | Menunggu… / Memulai panggilan… |
| `active` | `QUEUED` | `callWaiting` | Menunggu… / Posisi antrian ke-N · Batalkan |
| `active` | `RINGING` | `callWaiting` | Menunggu… / Menghubungkan ke Customer Service… · Batalkan |
| `active` | `ONGOING` | `call` | Live call UI (section 5, Phase 7) |
| `ended` | `ENDED` / `FAILED` after `ONGOING` | `call` | Ended view + optional ticket · Kembali |
| `ended` | `MISSED` / `CANCELLED` / `FAILED` before `ONGOING` | `callWaiting` | Terminal title + message · Kembali |
| `ended` | `null` (start failed) | `callWaiting` | Panggilan gagal dimulai + `errorMessage` · Kembali |

## 4. Shared type definitions

`src/services/api/types.ts` (copied from OpenAPI; do not add fields):

```ts
export type CallStatus = 'QUEUED' | 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED' | 'CANCELLED' | 'FAILED';
export type CallReason = 'GENERAL' | 'LOGIN_ISSUE' | 'BLOCK_CARD' | 'FRAUD_REPORT';
export type VerificationStatus = 'LOGGED_IN' | 'UNVERIFIED' | 'VERIFIED' | 'FAILED';
export type CandidateType = 'DIRECT' | 'RELAY';

export interface ApiSuccess<T> { success: true; data: T; server_time: string }
export interface ApiErrorBody { code: string; message: string; details?: unknown }
export interface ApiFailure { success: false; error: ApiErrorBody; server_time: string; server_message?: string }

export interface GuestSessionRequest { deviceId: string; guestName: string; guestPhone?: string | null }
export interface GuestSessionResponse { token: string; tokenType: 'Bearer'; expiresAt: string; callUuid: string }

export interface StartCallRequest { callReason: CallReason } // `context` is Part B only

export interface IceServer { urls: string[]; username: string; credential: string }
export interface RealtimeSession {
  callToken: string; expiresAt: string; signalingPath: string;
  iceServers: IceServer[]; iceExpiresAt: string;
  reconnect: { graceSec: number; retryDelaysMs: number[] };
}
export interface CallerCall {
  uuid: string; status: CallStatus; callReason: CallReason; verificationStatus: VerificationStatus;
  queuedAt: string; answeredAt: string | null; endedAt: string | null;
}
export type StartCallResponse = CallerCall & { session: RealtimeSession };
export interface CallSessionResponse { call: CallerCall; session: RealtimeSession }
export interface QueuePosition { status: CallStatus; position: number | null }

export const TERMINAL_STATUSES: readonly CallStatus[] = ['ENDED', 'MISSED', 'CANCELLED', 'FAILED'];
```

`src/services/call/types.ts`:

```ts
import type { CallerCall, CallReason, CandidateType } from '../api/types';

export interface QueuePositionEvent { position: number | null }
export interface ConsentPromptEvent { textVersion: string; textBody: string; textHash: string; nonce: string }
export interface ConsentRecordedEvent { decision: ConsentDecision }
export interface ProducerReadyEvent { role: 'CALLER' | 'AGENT' }
export interface PeerConnectionEvent { role: 'CALLER' | 'AGENT'; signaling: 'CONNECTED' | 'DISCONNECTED'; media: 'UNKNOWN' | 'CONNECTED' | 'DISCONNECTED' }
export interface CardBlockedEvent { maskedNumber: string; blockRef: string; blockedAt: string }
export interface TicketCreatedEvent { ticketNumber: string; subject: string }
export type ConsentDecision = 'GIVEN' | 'DECLINED';
export type AckResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

export type CallPhase = 'idle' | 'starting' | 'active' | 'ended';
export type MediaState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed';

export interface GuestCallForm { guestName: string; guestPhone: string | null; callReason: CallReason }

export interface CallState {
  phase: CallPhase;
  call: CallerCall | null;            // last server projection (REST or call_state)
  queuePosition: number | null;
  mediaState: MediaState;
  candidateType: CandidateType | null;
  agentConnection: PeerConnectionEvent | null;
  muted: boolean;
  speakerOn: boolean;
  ending: boolean;                    // hang-up/cancel request in flight
  answeredLocalAt: number | null;     // Date.now() when status first became ONGOING (timer base; avoids device clock skew)
  endedLocalAt: number | null;
  consentPrompt: ConsentPromptEvent | null;
  cardBlocked: CardBlockedEvent | null;
  ticket: TicketCreatedEvent | null;
  errorMessage: string | null;        // Indonesian, already user-safe
}
```

## 5. Phases

### Phase 0: Preflight and backend smoke test (no code changes)
1. Run `git status`, then `git checkout -b feature/voip-guest-call`.
2. Run the smoke test against the hosted API with `curl` from a scratch shell. Print only the fields listed below and never print the tokens.
   - `POST /api/guest/session` with body `{"deviceId":"plan-smoke-<random>","guestName":"Smoke Test"}`. Expect 201.
   - `POST /api/calls` with the guest token and body `{"callReason":"GENERAL"}`. Expect 201.
     - Record `data.status`, `data.session.signalingPath`, `data.session.iceServers[*].urls` and `data.session.reconnect`.
   - `POST /api/calls/{uuid}/cancel` with the **callToken**. Expect 200 with `status: "CANCELLED"`.
3. Check every `iceServers` URL. If any URL host is `localhost` or a private IP, **stop and ask** (see section 0).
4. Ask the user how a CS agent will be online for device testing (see section 0). Continue with Phases 1–7 while you wait; only section 6 needs the agent.

**Done when:** the smoke test passes, the TURN hosts are public, and the user has said how the agent side will be run.

### Phase 1: Development build, dependencies and native config
1. Install the dependencies:
   ```
   npx expo install expo-dev-client expo-secure-store expo-crypto react-native-webrtc @config-plugins/react-native-webrtc
   npm install mediasoup-client socket.io-client react-native-incall-manager
   ```
   These are the **only** new dependencies allowed. If `react-native-incall-manager` fails to build on the New Architecture, remove it, make `audioRoute.ts` a no-op, hide the speaker toggle, and report it.
2. Update `app.json` and keep the existing keys:
   ```json
   "plugins": [
     ["@config-plugins/react-native-webrtc", { "microphonePermission": "Izinkan wondr mengakses mikrofon untuk menelepon Customer Service." }],
     "expo-secure-store"
   ],
   "android": { "package": "com.bni.wondrtraining",
     "permissions": ["android.permission.RECORD_AUDIO", "android.permission.MODIFY_AUDIO_SETTINGS", "android.permission.ACCESS_NETWORK_STATE", "android.permission.INTERNET", "android.permission.BLUETOOTH_CONNECT"] },
   "ios": { "bundleIdentifier": "com.bni.wondrtraining",
     "infoPlist": { "NSMicrophoneUsageDescription": "Izinkan wondr mengakses mikrofon untuk menelepon Customer Service.", "UIBackgroundModes": ["audio"] } }
   ```
3. In `index.ts`, add `import { registerGlobals } from 'react-native-webrtc';` and call `registerGlobals();` before `registerRootComponent(App)`.
4. In `package.json`, add the scripts `"start:dev": "expo start --dev-client"` and `"android:dev": "expo run:android"`. Do not change the existing scripts.
5. Build and run on a physical Android device: run `npx expo prebuild --platform android --clean`, then `npm run android:dev`.
   - Do not commit `android/` or `ios/`; they are gitignored.
6. In `README.md`, add a "Development build (VoIP)" section explaining that Expo Go can no longer run the call feature, and how to run the prebuild/dev-build commands.

**Done when:** the dev build launches on the device, the existing flows (splash → login → home, Bantuan → support, card settings) still work, and `npm run typecheck` passes.

### Phase 2: Config, HTTP client, DTOs, API modules and device ID
1. **`src/config/env.ts`:** `export const API_BASE_URL = 'https://wondr-api.azzban.my.id';`. Add a comment noting that this is the hosted wondr Care backend.
2. **`src/services/api/types.ts`:** copy the first code block of section 4 exactly.
3. **`src/services/api/httpClient.ts`:**
   - `ApiError extends Error` with the fields `status: number`, `code: string`, `details?: unknown` and `retryAfterSec?: number`. Assign them in the constructor body; do not use parameter properties.
   - `apiRequest<T>(path, { method = 'GET', token, body, timeoutMs = 15000 })`:
     - Build the URL as `${API_BASE_URL}${path}`.
     - Set `Accept: application/json`. When a body is present, set `Content-Type: application/json` and send the body through `JSON.stringify`. When a token is present, set `Authorization: Bearer <token>`.
     - Use an `AbortController` for the timeout.
     - Parse the JSON. If `!res.ok` or `success === false`, throw `ApiError(res.status, error.code ?? 'HTTP_<status>', error.message, error.details, Retry-After)`. Otherwise return `data as T`. This is the only cast allowed, and it comes right after the `success === true` check.
     - On a network failure or timeout, throw `ApiError(0, 'NETWORK_ERROR' | 'TIMEOUT', …)`.
4. **`src/services/api/guestApi.ts`:** `startGuestSession(req: GuestSessionRequest)` sends `POST /api/guest/session`.
5. **`src/services/api/callApi.ts`:**
   - `startCall(token, req)`
   - `getQueuePosition(uuid, callToken)`
   - `cancelCall(uuid, callToken)`
   - `hangUpCall(uuid, callToken)`
   - `renewCallSession(uuid, token)`

   Pass the uuid through `encodeURIComponent`.
6. **`src/services/api/errorMessages.ts`:** `toUserMessage(err: unknown): string` returns:

   | Case | Text |
   |---|---|
   | `NETWORK_ERROR`/`TIMEOUT` | `Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.` |
   | 429 | `Terlalu banyak percobaan. Coba lagi dalam {ceil(retryAfterSec/60)} menit.` |
   | 409 on start | `Masih ada panggilan aktif dari perangkat ini. Coba lagi beberapa saat lagi.` |
   | 400 | `Data yang kamu isi belum sesuai.` |
   | 503/5xx | `Layanan CS sedang gangguan. Coba lagi nanti.` |
   | anything else | `Terjadi kesalahan. Coba lagi.` |
7. **`src/services/device/deviceId.ts`:** `getDeviceId(): Promise<string>` reads the SecureStore key `wondr.deviceId`. If the key is missing, it creates `` `wondr-${Platform.OS}-${Crypto.randomUUID()}` `` (≤64 chars), saves it and returns it. Part B login must reuse this same ID.

**Done when:** typecheck passes. As a temporary check, call `startGuestSession` once from a dev-only button or a `useEffect`, log only `callUuid`, then **remove** the check code.

### Phase 3: Signaling client (`src/services/call/types.ts`, `src/services/call/signalingClient.ts`)
- **`src/services/call/types.ts`:** copy the second code block of section 4 exactly.
- `class SignalingClient`:
  - **`connect(signalingPath, getToken: () => string, reconnectDelaysMs: number[])`:**
    - Call `io(API_BASE_URL, { path: signalingPath, transports: ['websocket'], auth: cb => cb({ token: getToken() }), reconnection: true, reconnectionDelay: delays[0] ?? 2000, reconnectionDelayMax: delays[delays.length-1] ?? 10000 })`.
    - Pass a **function** as `auth` so that every reconnect uses the latest renewed token.
  - **`request<T>(event, payload, timeoutMs = 10000): Promise<T>`:**
    - Call `socket.timeout(timeoutMs).emitWithAck(event, payload)` and read the result as `AckResult<T>`.
    - If `ok === false`, throw `SignalingError(code, message)`. A timeout throws `SignalingError('TIMEOUT')`.
  - **`on<T>(event, handler: (payload: T) => void): () => void`** returns an unsubscribe function.
  - **`onConnectionChange(handler: (connected: boolean) => void)`**, plus **`onConnectError(handler: (code: string, retryAfterSec?: number) => void)`**, which reads `err.data?.code` safely through `unknown` narrowing.
  - **`disconnect()`**, and an **`isConnected`** getter.
- Internally, use the untyped `Socket` from `socket.io-client`. The public methods above are the typed surface.

**Done when:** typecheck passes.

### Phase 4: Media engine and audio route
1. **`src/services/call/micPermission.ts`:**
   - `ensureMicPermission(): Promise<boolean>`.
   - On Android, call `PermissionsAndroid.request(RECORD_AUDIO)` with an Indonesian rationale.
   - On iOS, return `true`; `getUserMedia` will prompt.
2. **`src/services/call/audioRoute.ts`:**
   - `startCallAudio()`: `InCallManager.start({ media: 'audio' })`
   - `setSpeaker(on)`: `InCallManager.setForceSpeakerphoneOn(on)`
   - `stopCallAudio()`: `InCallManager.stop()`
   - If the library has no TS types, add a minimal `src/types/react-native-incall-manager.d.ts` that declares only these three methods.
3. **`src/services/call/mediaEngine.ts`:** `class MediaEngine`:
   - **Constructor:** `(signaling: SignalingClient, onState: (s: MediaState, candidate?: CandidateType) => void)`.
   - **`start(iceServers: IceServer[], policy: 'all' | 'relay' = 'all')`:** follows section 2.4 exactly.
     - Pass `handlerName: 'ReactNative106'`. Check that this handler name exists in the installed `mediasoup-client` version; if it is missing, stop and report.
     - Guard against overlapping `consume` calls with a flag, and do nothing if a consumer already exists.
     - Subscribe to `producer_ready` and call `tryConsume()` when `role === 'AGENT'`.
   - **Send transport `'connectionstatechange'`:**
     - `connected`: run `detectCandidateType()`, send `media_connected { candidateType }`, then `onState('connected', type)`.
     - `disconnected`: send `media_disconnected {}`, call `onState('reconnecting')`, then `restartIce()`.
     - `failed`: call `close()`, then `start(iceServers, 'relay')` once. If that also fails, call `onState('failed')`.
   - **`restartIce()`:** for each transport, send `restart_ice { transportId }`, then call `transport.restartIce({ iceParameters })`.
   - **`detectCandidateType()`:**
     - Call `sendTransport.getStats()`.
     - Find the `candidate-pair` whose `state` is `'succeeded'` and that is `nominated` or `selected`, then look up its `localCandidateId`.
     - If that local candidate's `candidateType` is `'relay'`, or it has `relayProtocol`, return `'RELAY'`. Otherwise return `'DIRECT'`.
     - Read the stats fields with a small helper, `readString(obj: unknown, key: string): string | undefined`, so no `any` is needed.
   - **`setMuted(m)`:** call `producer.pause()` to mute and `producer.resume()` to unmute.
   - **`close()`:** stop the mic tracks, close the producer, consumer and both transports, and remove every listener it added. It must be safe to call twice.
   - **Error handling:** if a media request fails with `SignalingError` code `NOT_FOUND` while the call is `ONGOING`, the SFU has restarted. Call `close()` and then `start()` again from `get_rtp_capabilities`.

**Done when:** typecheck passes. You can only test it at runtime in Phase 6.

### Phase 5: Call controller and context
1. **`src/services/call/activeCallStore.ts`:** `saveActiveCall({ uuid, callToken, expiresAt })`, `loadActiveCall()` and `clearActiveCall()`, all using the SecureStore key `wondr.activeCall` (JSON).
2. **`src/services/call/callController.ts`:** `class CallController`. It is an external store: `subscribe(listener)` and `getSnapshot(): CallState`. Every update creates a new state object.
   - Private fields: `callToken`, `session`, `signaling`, `media`, `renewTimer`, `pollTimer`, `wrapUpTimer`, `starting` (blocks double taps).
   - **`startGuestCall(form: GuestCallForm)`:**
     1. If `starting` is set, or the phase is `starting` or `active`, return.
     2. Reset the state, then set `phase = 'starting'`.
     3. Call `ensureMicPermission()`. If it returns false, set `phase 'ended'` with `errorMessage 'Izin mikrofon dibutuhkan untuk menelepon CS.'`. **No API call is made.**
     4. `deviceId = await getDeviceId()`, then `startGuestSession({ deviceId, guestName, guestPhone })`.
     5. `startCall(guest.token, { callReason })`.
        - On a 409 whose `details.activeCallUuid` matches `loadActiveCall().uuid`, rejoin instead: `renewCallSession(uuid, storedCallToken)`, and use the returned `{ call, session }`.
        - On any other error, set `phase 'ended'` and `errorMessage = toUserMessage(err)`.
     6. `adoptSession(call, session)`:
        - Store `callToken`, then call `saveActiveCall` and `scheduleRenewal()`.
        - Set `phase 'active'` and call `applyCall(call)`.
        - Call `signaling.connect(session.signalingPath, () => this.callToken, session.reconnect.retryDelaysMs)` and attach the listeners listed below.
   - **Listeners:**
     - `call_state` → `applyCall`.
     - `queue_position` → `queuePosition`.
     - `consent_prompt` / `consent_recorded`.
     - `peer_connection` → `agentConnection`, only when `role === 'AGENT'`.
     - `card_blocked` and `ticket_created`.
     - `server_shutdown` → `mediaState 'reconnecting'`.
     - Connection change: while the socket is down and the status is `QUEUED`/`RINGING`, poll `getQueuePosition` every 10 s and feed the result to `applyCall`/`queuePosition`. Stop polling when the socket is back.
     - `connect_error`:
       - `UNAUTHORIZED`: renew the session once, then let the socket reconnect.
       - `NOT_FOUND` or `CONFLICT`: reconcile with `getQueuePosition`.
       - `RATE_LIMITED`: show the error.
   - **`applyCall(c)`:**
     - Ignore it if it is for a different uuid.
     - Set `call`.
     - The first time the status becomes `ONGOING`: set `answeredLocalAt = Date.now()`, `startCallAudio()`, `setSpeaker(false)`, then `media.start(session.iceServers)` with `mediaState 'connecting'`.
     - On a status in `TERMINAL_STATUSES`: run `teardown()`, set `endedLocalAt`, and set `phase 'ended'`.
       - If the status is `ENDED`, keep the socket open for up to 60 s (`wrapUpTimer`) to catch `ticket_created`, then disconnect.
       - Otherwise disconnect right away.
   - **`cancel()`:**
     - Only allowed when the status is `QUEUED`/`RINGING`.
     - Set `ending = true`, then `cancelCall` → `applyCall(result)`.
     - On a 409, reconcile with `getQueuePosition`: the call may have just become `ONGOING`.
     - On a network error, set `errorMessage` and keep the state.
   - **`hangUp()`:**
     - Only allowed when the status is `ONGOING`.
     - Set `ending = true`, then `hangUpCall` → `applyCall(result)`.
     - **If it fails:** still run `teardown()` locally and set `phase 'ended'` with `errorMessage 'Panggilan diakhiri dari perangkatmu.'`. The server marks the call `FAILED` after the 45 s grace.
   - **`setMuted(m)`, `toggleSpeaker()`:** update both the media/audio route and the state.
   - **`answerConsent(decision)`:** send `consent { callUuid, decision, textVersion, nonce, deviceInfo: \`${Platform.OS} ${String(Platform.Version)}\` }`. On ack, clear `consentPrompt`. On error, also clear it and do not block the call.
   - **`scheduleRenewal()`:**
     - Set a timer for `min(expiresAt, iceExpiresAt) − 120 s`.
     - When it fires, call `renewCallSession(uuid, callToken)` and update `callToken`, `session.iceServers` and the saved active call, then reschedule.
     - On a 409, reconcile with `getQueuePosition`.
   - **`teardown()`:**
     - Call `media.close()` and `stopCallAudio()`.
     - Clear the renew and poll timers and `clearActiveCall()`.
     - Leave `callToken` in memory until `reset()` so the 60 s wrap-up socket still works.
   - **`reset()`:** run `teardown()`, disconnect the socket, clear `wrapUpTimer`, null the tokens, and set the state back to `idle`.
3. **`src/context/CallContext.tsx`:**
   - `CallProvider` creates one controller with `useRef`.
   - `useCall()` returns `{ state: useSyncExternalStore(c.subscribe, c.getSnapshot), startGuestCall, cancel, hangUp, setMuted, toggleSpeaker, answerConsent, reset }`. Bind the methods.
   - Throw if `useCall` is used outside the provider.
4. In **`App.tsx`**, wrap `<AppNavigator />` with `<CallProvider>`.

**Done when:** typecheck passes.

### Phase 6: Guest form, waiting screen and navigation
1. **`src/constants/CallReasons.ts`:**
   - Export `callReasonOptions: { value: CallReason; label: string }[]` with these entries:
     - `GENERAL` → "Pertanyaan umum"
     - `LOGIN_ISSUE` → "Kendala login"
     - `BLOCK_CARD` → "Blokir kartu"
     - `FRAUD_REPORT` → "Laporan penipuan"
   - Also export a `callReasonLabel(reason)` helper.
2. **`src/components/call/GuestCallSheet.tsx`:**
   - **Props:** `{ visible, onClose, onSubmit: (form: GuestCallForm) => void }`.
   - **Content:** a `BottomSheetModal` with the title "Telepon CS", plus:
     - a "Nama" `TextInput` (required; `trim`, 1–100 characters)
     - a "Nomor HP (opsional)" input with `keyboardType="phone-pad"`, validated against `/^(\+62|62|0)8\d{7,12}$/`, at most 20 characters
     - the reason as four selectable chips, defaulting to `GENERAL`
     - the button "Mulai panggilan"
   - **Validation errors:**
     - Name: `Nama wajib diisi.`
     - Phone: `Nomor HP tidak valid.`
   - On submit, send `guestPhone` as the trimmed value or `null`.
   - Keep the sheet's styles inside the component file with `createStyles(u)`, the same way `BottomSheetModal.tsx` does.
3. **`src/screens/supportScreen/index.tsx`:**
   - Rename the prop `onCall` to `onCallStarted`.
   - The "Telepon bebas pulsa" button opens `GuestCallSheet`.
   - On submit: close the sheet, call `void startGuestCall(form)` (from `useCall()`), then call `onCallStarted()`.
   - Nothing else on this screen changes.
4. In **`src/constants/ScreenNames.ts`**, add `callWaiting: 'callWaiting'`. `ScreenName` updates automatically.
5. **`src/screens/callWaitingScreen/`** (`index.tsx` and `styles.ts`). Keep it **deliberately minimal**: a white background (`colors.white`), centered content, and no illustration.
   - **Props:** `{ onExit: () => void }`. The screen reads `useCall().state`.
   - **Main text** (`font.bold`, 24·u): `Menunggu…` while the call is not terminal and there is no error. Otherwise it is the terminal title.
   - **Secondary line** by state:

     | State | Secondary line |
     |---|---|
     | `starting` | `Memulai panggilan…` |
     | `QUEUED` + position | `Posisi antrian ke-{n}` |
     | `QUEUED`, no position | `Kamu sedang dalam antrian` |
     | `RINGING` | `Menghubungkan ke Customer Service…` |
     | `MISSED` | title `CS sedang sibuk`; line `Belum ada CS yang tersedia. Silakan coba lagi nanti.` |
     | `CANCELLED` | title `Panggilan dibatalkan` |
     | `FAILED` | title `Panggilan gagal`; line `Koneksi terputus. Silakan coba lagi.` |
     | error (phase `ended`, no call) | title `Panggilan gagal dimulai`; line `errorMessage` |

   - **Actions:**
     - While waiting: a plain text button "Batalkan", which calls `cancel()`. Disable it while `ending`.
     - When terminal or on error: a `Button` labelled "Kembali", which calls `reset()` and then `onExit()`.
6. **`src/navigation/AppNavigator.tsx`:**
   - Read `useCall()`.
   - `support`: `onCallStarted={() => setScreen(screens.callWaiting)}`.
   - Render `callWaiting`: `<CallWaitingScreen onExit={() => setScreen(screens.support)} />`.
   - `useEffect`: when `screen === screens.callWaiting` and `state.call?.status === 'ONGOING'`, call `setScreen(screens.call)`.
   - `call`: `<CallScreen onExit={() => { reset(); setScreen(screens.support); }} />`.
   - Add `callWaiting` to `backHandledScreens`. The Android back button then behaves as follows:
     - **`callWaiting` while active or starting:** show `Alert` "Batalkan panggilan?" with the buttons "Lanjut menunggu" (cancel) and "Batalkan" (destructive, calls `cancel()`).
     - **`callWaiting` when terminal:** call `reset()`, then go to `support`.
     - **`call` while `ONGOING`:** keep the existing "Tutup panggilan?" alert. Its destructive action now calls **`hangUp()`** and stays on the screen to show the ended view.
     - **`call` when terminal:** call `reset()`, then go to `support`.

**Done when:** typecheck passes, and on the device a guest can submit the form and see the waiting screen with a live queue position. Cancelling works and "Kembali" returns to Support.

### Phase 7: CallScreen adjustments (`src/screens/callScreen/`)
Keep the existing layout (brand, pulse rings, avatar, title, controls) and add the payload-driven pieces. The props become `{ onExit: () => void }`, and all state comes from `useCall()`.

| Element | Source | Behaviour |
|---|---|---|
| Subtitle (replaces "Telepon bebas pulsa") | `call.callReason` | `callReasonLabel(reason)`, e.g. "Kendala login" |
| Verification chip (new, under subtitle) | `call.verificationStatus` | `UNVERIFIED` → "Belum terverifikasi" (neutral); `VERIFIED` → "Identitas terverifikasi" (turquoise); `FAILED` → "Verifikasi gagal" (danger); `LOGGED_IN` → "Nasabah wondr" (Part B) |
| Duration pill | `answeredLocalAt` / `endedLocalAt` + `mediaState` | `connecting` → "Menghubungkan audio…"; `reconnecting` → "Menyambungkan ulang…"; `failed` → "Audio bermasalah"; `connected` → `mm:ss` timer from `answeredLocalAt` (keep the existing interval + `AppState` refresh) |
| Agent connection note (new, small text) | `agentConnection` | When `signaling === 'DISCONNECTED'` or `media === 'DISCONNECTED'`: "Koneksi CS terputus, menunggu tersambung kembali…" |
| Card-blocked banner (new) | `cardBlocked` | "Kartu {maskedNumber} berhasil diblokir · Ref {blockRef}" |
| Mute | `muted` / `setMuted` | Real mute via producer pause; disabled until `mediaState !== 'connecting'` |
| Speaker | `speakerOn` / `toggleSpeaker` | Real audio route; hidden if audioRoute is a no-op (Phase 1 fallback) |
| Hang-up button | `hangUp()` | Disabled while `ending`; label "Mengakhiri…" while in flight |
| Consent sheet (new) | `consentPrompt` | `BottomSheetModal dismissable={false}`: title "Persetujuan rekaman", body `textBody`, buttons "Setuju" (`GIVEN`) and "Tolak" (`DECLINED`) |
| Ended view (new; replaces controls when the call is terminal or phase is `ended`) | `call.status`, `endedLocalAt`, `ticket`, `errorMessage` | Stop the pulse animation. Title "Panggilan berakhir"; final duration; reason line: `ENDED` + hang-up by user → "Kamu mengakhiri panggilan"; `ENDED` otherwise → "Panggilan diakhiri oleh CS"; `FAILED` → "Koneksi terputus". If `ticket` is set: "Tiket {ticketNumber}: {subject}" (it may appear up to 60 s later). Shows `errorMessage` if set. Button "Kembali" → `onExit()` |

`CallerCall` has no `endedBy`, so the controller records `endedByMe = true` when **this device's** `hangUp()` succeeds. Add that field to `CallState`. Put the new styles in `styles.ts` using the existing tokens and the `u` scaling.

**Done when:** typecheck passes and every scenario in section 6 that you can run without changing the backend passes on a device.

## 6. Verification

**Static check:** `npm run typecheck` passes with zero errors.

**On a device:** use the Android dev build on a physical phone. Someone must be online as an AGENT on the agent console (see section 0).

| # | Scenario | Expected |
|---|---|---|
| 1 | Bantuan → Telepon bebas pulsa → fill the form → Mulai panggilan | Waiting screen shows "Menunggu…" and "Posisi antrian ke-1" |
| 2 | Agent accepts | Within about 5 s the app is on CallScreen; the pill goes "Menghubungkan audio…" → timer; **two-way audio** works |
| 3 | Mute / unmute | The agent can't hear / can hear the caller again |
| 4 | Speaker toggle | Audio moves between earpiece and loudspeaker |
| 5 | Caller hangs up | Ended view "Kamu mengakhiri panggilan"; the agent console shows ENDED; the mic indicator turns off |
| 6 | Agent ends the call, then creates a ticket during wrap-up | Ended view "Panggilan diakhiri oleh CS"; the ticket line appears within 60 s |
| 7 | Cancel on the waiting screen | "Panggilan dibatalkan" → Kembali → Support |
| 8 | Agent rejects / lets it ring 30 s | The waiting screen goes back to the queue text and the call stays alive |
| 9 | No agent online for 300 s (optional, slow) | "CS sedang sibuk" |
| 10 | Deny mic permission | Error on the waiting screen; **no** `/api/guest/session` request is sent |
| 11 | Double-tap "Mulai panggilan" | Only one guest session and one call are created |
| 12 | Airplane mode for about 10 s during a call | "Menyambungkan ulang…", then audio recovers; longer than 45 s → "Koneksi terputus" |
| 13 | Consent sheet → Setuju / Tolak | The sheet closes and the call continues either way |
| 14 | Agent verifies the guest; agent blocks a card | Chip → "Identitas terverifikasi"; card-blocked banner appears |
| 15 | Android back on waiting / on call | Confirm dialogs; the destructive action cancels or hangs up |
| 16 | Regression | Login (biometric), home, card settings and the WhatsApp link work exactly as before |
| 17 | Logcat / Metro logs | No tokens, phone numbers, nonces or TURN credentials appear |

## 7. Known tricky spots

| Where | Problem | Fix |
|---|---|---|
| Backend docs | `docs/api-contract.md` §5.2 gets these wrong: `recording_consent`, `queue_position.uuid`, `consent_prompt.promptText`, `producer_ready.producerId`, `peer_connection.side/state`, the `card_blocked` fields | Use the section 2.2 names (`consent`, `{position}`, `{textVersion,textBody,textHash,nonce}`, `{role}`, `{role,signaling,media}`, `{maskedNumber,blockRef,blockedAt}`) |
| `registerGlobals()` | mediasoup-client needs the WebRTC globals before `new Device()` | Call it first in `index.ts` |
| mediasoup handler | Detection fails in RN | Pass `handlerName: 'ReactNative106'` explicitly |
| `consume` returns `null` | The agent is not producing yet | Wait for `producer_ready {role:'AGENT'}` and retry; guard against overlapping calls |
| Remote audio | No `<audio>` element in RN | react-native-webrtc plays remote audio tracks automatically; never call `track.stop()` on the remote track while the call is live |
| Guest token lifetime | 15 min, one call only | Switch to `callToken` right after `POST /api/calls`; a new call means a new guest session |
| Socket token refresh | The call token is checked only at handshake | Use `auth` as a function that reads the current token |
| Device clock skew | `answeredAt` comes from server time | Base the timer on `answeredLocalAt` |
| Hang-up HTTP failure | Does not prove the call ended | Tear down locally; the server fails the call after 45 s; show the note |
| Guest rate limit | 5 sessions per device per 15 min | Avoid retry loops; show the 429 text with Retry-After |
| Metro resolution | `mediasoup-client` / `socket.io-client` package `exports` | If a subpath fails to resolve, read the package's `exports` and report; don't add random polyfills |
| `npm run web` | react-native-webrtc is native only | The web target is not supported for calls; note it in the README and don't spend time on it |
| Background audio | Android may kill the call in the background (no foreground service) | Out of scope for Part A; mention it in the final report |

## 8. Commits (one per phase, branch `feature/voip-guest-call`)
1. `chore(voip): add dev client, webrtc deps and mic permissions`
2. `feat(voip): add api client, caller DTOs and device id`
3. `feat(voip): add socket.io signaling client`
4. `feat(voip): add mediasoup media engine and audio route`
5. `feat(voip): add call controller and call context`
6. `feat(voip): guest call form, waiting screen and navigation`
7. `feat(voip): wire call screen to live call state`

## 9. Out of scope for Part A
- Callback request (`POST /callback`)
- Guest ticket lookup (`POST /api/guest/tickets/lookup`)
- CallKit / Android foreground service
- Verifying on iOS
- Web
- Everything in Part B

# PART B: Logged-in caller (outline only; DO NOT IMPLEMENT yet)

Wait for the user to confirm the open decisions before turning this part into phases.

1. **Customer login (core-sim, hosted at `https://wondr-core.azzban.my.id`):**
   - `POST /wondr/auth/login { phone, password, device_id }` returns `{ access_token (RS256, 15 min), token_type, expires_in: 900, refresh_token }`. This response is **not** wrapped in the envelope.
   - `POST /wondr/auth/refresh { refresh_token, device_id }`; refresh tokens rotate and last 30 days.
   - `POST /wondr/auth/logout { refresh_token }`.
   - `device_id` **must** be `getDeviceId()`, because the backend takes the caller's device from the token's `device_id` claim.
   - The dev account is phone `080000000003`, password `password123`.
   - Store the tokens with `expo-secure-store`.
   - Profile data (`sub`, `cif`, `name`, `phone`) comes from decoding the JWT payload. No customer object is returned.
2. **Open decision:** how to change `LoginScreen`. One option is a real phone + password form with biometric re-login through the stored refresh token. The other is to keep biometric and use a demo account. Wire the dead "Log out" button.
3. **Entry point:** add a "Bantuan / Hubungi CS" entry on `HomeScreen`. It opens a reason picker; there is no name/phone form.
4. **Controller:**
   - Add `startCustomerCall({ callReason, context? }, accessToken)`. It reuses everything from `adoptSession` onward.
   - `context` is `{ txRef?, txType?, txStatus? (≤40), cardLast4? (4 digits) }`. Never send full card numbers, `;` or `=`.
   - `verificationStatus` is `LOGGED_IN`.
   - On a 409, rejoin through `renewCallSession(activeCallUuid, accessToken)`; the customer JWT is allowed there.
5. **Extras:**
   - Call history: `GET /api/me/calls?from&to&page&pageSize`.
   - Tickets: `GET /api/me/tickets`, `GET /api/me/tickets/{ticketNo}` and `POST /api/me/tickets/{ticketNo}/reply { message ≤1000 }`, only when the ticket's `needsAction` is true.
   - Callback (`POST /api/calls/{uuid}/callback { phone? }`) when the call is `MISSED`/`FAILED`/`CANCELLED`.
6. **Reuse:** `SignalingClient`, `MediaEngine`, `CallWaitingScreen` and `CallScreen` stay unchanged.

## 10. Final report to the user
When Part A is done, report:
- the phases completed and the commit hashes
- the dependency versions installed
- the TURN hosts seen in Phase 0
- the results of section 6, scenario by scenario (pass / fail / not run, and why)
- any deviations from this plan and why
- any fallbacks used (for example, speaker disabled)
- known limitations, such as background audio
