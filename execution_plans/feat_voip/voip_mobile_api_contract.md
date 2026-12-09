# wondr Care — Mobile VoIP API Contract & Integration Flow

**Target:** React Native (Android/iOS) · Caller-side integration  
**Backend reference:** wondr Care Backend API v1.5.0, Phase 1 + Phase 1.5 (OpenAPI 3.0)  
**Reviewed:** 8 December 2026  
**Status:** Integration draft — endpoint inventory verified; detailed DTO and realtime protocol pending verification.

**Source of truth**

- Primary API contract: [wondr Care Swagger UI](https://wondr-api.azzban.my.id/docs).
- Machine-readable specification: [openapi.yaml](https://wondr-api.azzban.my.id/docs/openapi.yaml).
- Realtime references named by Swagger: `docs/api-contract.md` and `docs/realtime-api.md` (backend repository).

The Swagger UI was inspected directly in the browser. The raw YAML and the two realtime documents could not be inspected in full. HTTP methods, paths, operation purposes, authentication scheme descriptions, response envelope and the explicitly documented `session.callToken` field below are verified from the UI. Schema names listed in Swagger are used as references, not as verified field-level mappings. Exact request/response properties, required fields, enum values, endpoint-specific accepted tokens, HTTP status codes and Socket.IO event contracts must be checked against the primary contract before implementation. No requests that create or mutate calls were executed.

**Scope and shared conventions**

This document is written from the mobile developer's perspective: initiate and control an in-app audio call to customer service, render queue and call state, and manage realtime connectivity. Agent routing, verification, call assignment and database persistence are backend/staff responsibilities. Ticket and history operations are included only as related post-call capabilities.

- Candidate remote base URL: `https://wondr-api.azzban.my.id` (the documentation host; confirm API routing with the backend team). Swagger lists `http://localhost:3000` for local backend and `http://localhost:5173` for local mockup reverse proxy. A physical device cannot use the development computer's `localhost` directly.
- REST handles the business lifecycle; Socket.IO handles signaling; WebRTC with mediasoup SFU handles audio. Socket.IO is not interchangeable with a raw WebSocket client.
- Send HTTP bearer tokens using `Authorization: Bearer <token>`; never use query-string tokens. For a JSON request body, use `Content-Type: application/json`.
- A guest does not need a Wondr account login, but is **not** an anonymous caller for the entire flow: the guest session provides a call-scoped JWT. Both caller types use a short-lived Call Token for signaling and call continuation.
- Staff JWTs and staff-only endpoints must never be consumed by the mobile caller.

Verified JSON response envelope (illustrative values, not a specific endpoint response):

```json
{
  "success": true,
  "data": {},
  "server_time": "<ISO-8601 UTC>"
}
```

```json
{
  "success": false,
  "error": {
    "code": "<CODE>",
    "message": "<MESSAGE>"
  },
  "server_time": "<ISO-8601 UTC>"
}
```

`error.details` is optional; development/staging may include `server_message` for debugging. Handle HTTP failures and the envelope, do not display raw server diagnostics to customers, and do not log tokens or sensitive customer data.

The two sections below use **proposed mobile UI states**, not backend `CallStatus` enum values. `TBD` means the backend specification must be consulted; it does not imply an empty body or an optional parameter.

## 1. Authenticated flow — logged-in Wondr customer

### 1.1 Entry conditions and authentication

The customer opens wondr Care from the authenticated banking app. Reuse the Wondr Customer JWT already issued by Wondr Auth. Swagger mentions core-sim `POST /wondr/auth/login` as a token issuer; that is not the staff login endpoint and its full contract is not verified here. No guest bootstrap is needed.

Before creating a call, the mobile app should check network availability, request microphone permission, and prevent duplicate start-call submissions. If permission is denied, keep the user in the pre-call screen and do not create a call unnecessarily.

### 1.2 REST API contract — authenticated caller

| Trigger / mobile purpose | Method & path | Credential | Request / response contract reference |
|---|---|---|---|
| Tap call customer service | `POST /api/calls` | Wondr Customer JWT | `StartCallRequest` → `StartCallResponse`; response includes `session.callToken` |
| Render / refresh queue | `GET /api/calls/{uuid}/queue-position` | Caller credential* | Path `uuid`; relevant schema `QueuePosition` |
| Cancel queued or ringing call | `POST /api/calls/{uuid}/cancel` | Caller credential* | Path `uuid`; body and response TBD |
| Request callback | `POST /api/calls/{uuid}/callback` | Caller credential* | Path `uuid`; relevant schema `RequestCallbackRequest`; response TBD |
| End ongoing call | `POST /api/calls/{uuid}/hang-up` | Caller credential* | Path `uuid`; body and response TBD; `EndCallRequest` exists, binding unverified |
| Issue / renew realtime session | `POST /api/calls/{uuid}/session` | Caller credential* | Path `uuid`; `session.callToken` documented in response; exact envelope payload TBD |
| Fetch fresh ephemeral TURN credentials | `GET /api/turn-credentials` | Authorized call credential* | Relevant schema `TurnCredentials`; query parameters / binding TBD |
| Show own call history | `GET /api/me/calls` | Wondr Customer JWT | Pagination, filters and response TBD; `CallerCall` is a listed schema |
| Show own Mini-Tickets | `GET /api/me/tickets` | Wondr Customer JWT | Pagination, filters and response TBD |
| Show ticket & public timeline | `GET /api/me/tickets/{ticketNo}` | Wondr Customer JWT | Path `ticketNo`; relevant schema `CustomerTicketDetail` |
| Reply to waiting ticket | `POST /api/me/tickets/{ticketNo}/reply` | Wondr Customer JWT | Path `ticketNo`; relevant schema `ReplyToTicketRequest`; allowed for `WAITING_CUSTOMER` |

\* Caller credential: the Wondr Customer JWT identifies the caller, and the Call Token is documented for call continuation. The exact accepted token(s) per endpoint, including TURN and session renewal, must be read from OpenAPI `security` definitions. Do not guess or send multiple bearer tokens.

**Start-call request template (not an executable payload)**

```http
POST /api/calls
Authorization: Bearer <WONDR_CUSTOMER_JWT>
Content-Type: application/json

<JSON matching StartCallRequest>
```

Read the created call's UUID and business status from the actual `StartCallResponse` DTO, and extract `data.session.callToken` from the success envelope. The UUID and status field paths must be verified. Retain the UUID, token and realtime session details in a call-scoped store; keep the call token in memory by default.

### 1.3 End-to-end sequence — mobile POV

```mermaid
sequenceDiagram
    actor U as Customer
    participant M as React Native
    participant R as REST API
    participant S as Socket.IO / SFU
    participant A as Agent dashboard
    U->>M: Tap Call wondr Care
    M->>M: Reuse Customer JWT, check mic permission
    M->>R: POST /api/calls
    R-->>M: Call UUID + realtime session + Call Token
    M->>S: Connect signaling using Call Token
    loop While waiting, if polling needed
        M->>R: GET /api/calls/{uuid}/queue-position
        R-->>M: Queue position
    end
    alt Customer cancels while queued/ringing
        M->>R: POST /api/calls/{uuid}/cancel
        M->>M: Cleanup and return to Care screen
    else Customer requests callback
        M->>R: POST /api/calls/{uuid}/callback
        M->>M: Render confirmed callback result
    else Agent answers
        A->>R: POST /api/calls/{uuid}/answer
        S-->>M: Answer/state notification (event TBD)
        M<<->>S: Negotiate mediasoup media (events TBD)
        A<<->>S: Agent media negotiation
        M<<->>S: WebRTC audio
        S<<->>A: WebRTC audio
        alt Customer ends call
            M->>R: POST /api/calls/{uuid}/hang-up
        else Agent ends call
            A->>R: POST /api/calls/{uuid}/end
            S-->>M: Terminal notification (event TBD)
        end
        M->>M: Cleanup media, listeners, timers and call token
        M->>R: GET /api/me/calls (on history screen)
    end
```

This is an integration design. The source confirms the REST paths and signaling/media technologies, but exact realtime notifications and negotiation timing are not yet verified. Callback state must follow the actual backend response, rather than assuming callback automatically terminates the call.

### 1.4 Mobile execution and UI handling

| Stage / proposed UI state | Mobile responsibility | Transition condition |
|---|---|---|
| `IDLE` → `STARTING` | Validate auth, connectivity and mic permission; send start request once | User initiates call |
| `WAITING` / `RINGING` | Save call UUID/session, connect signaling, show queue and cancel/callback controls; optionally poll queue | Backend confirms relevant business status |
| `CONNECTING` | Negotiate media when allowed by realtime protocol | Backend/signaling permits media setup |
| `IN_CALL` | Render timer, mute, speaker routing and hang-up | Backend accepts the call and media is established |
| `RECONNECTING` | Attempt recovery of existing call; renew session/TURN if required | Network or media disruption |
| `ENDING` → `FINISHED` | Request hang-up or receive terminal notification; release resources | Server-confirmed terminal state, or explicit local failure handling |

For authenticated calls, the mobile app can refresh call history after the session ends. Ticket creation remains a staff operation; the customer may view tickets and reply only when supported by the backend.

### 1.5 Realtime and WebRTC integration (shared design for both flows)

Verified: signaling is Socket.IO at `/ws/signaling`, media negotiation uses `mediasoup-client`, and the short-lived Call Token is returned by start-call and session-renewal operations. Confirm whether `/ws/signaling` is the Socket.IO transport path or namespace, and the precise token handshake placement before connecting.

Proposed implementation responsibilities, subject to the backend realtime contract:

1. Register signaling listeners and authenticate the connection with the current Call Token. Do not embed it in the URL.
2. Obtain router RTP capabilities and initialize the compatible mediasoup client Device.
3. Create send/receive transports using server-provided transport settings and ICE configuration. Follow the backend's exact event/acknowledgement order.
4. Get a microphone audio track through React Native WebRTC; produce local audio and consume the agent's audio via SFU when permitted by signaling. Apply any server-required consumer resume step.
5. Render connected state only after the applicable backend and media readiness conditions are met. Handle mute locally and speaker routing via the native audio layer.
6. On a network change, attempt to restore the existing authorized call rather than creating another call. Use `POST /api/calls/{uuid}/session` for supported renewal and `GET /api/turn-credentials` when fresh TURN credentials are required. Exact renewal triggers and transport recovery rules remain TBD.
7. On terminal state, stop local microphone tracks, close producer/consumer and transports, remove scoped signaling listeners, stop timers/polling, and clear call-scoped secrets. A failed hang-up HTTP request does not prove the backend call has ended; release local audio and reconcile server state via a supported mechanism.

The sequence above reflects generic mediasoup client integration, not verified Socket.IO event names. Do not implement a guessed `offer`, `answer`, `join`, or `produce` event contract. Obtain `docs/realtime-api.md` and `docs/api-contract.md` for event names, payloads, acknowledgement/error format, event ordering, transport setup, resume and terminal notifications.

### 1.6 Mobile implementation boundaries and acceptance criteria

Suggested modules (not backend requirements): `call.api.ts` (REST), `signaling.service.ts` (Socket.IO), `media.service.ts` (mediasoup/WebRTC), `audio.service.ts` (native microphone/audio routing), and `call.store.ts` or a call controller (state and orchestration). Keep authentication separate and inject the appropriate credential per operation. Use secure storage for existing long-lived account credentials, not unencrypted AsyncStorage. Candidate libraries: `socket.io-client`, `mediasoup-client`, `react-native-webrtc`; confirm compatible versions and native builds. Expo Go is not sufficient for arbitrary native WebRTC modules.

Acceptance checks:

- [ ] A logged-in customer can initiate a call without guest bootstrap or staff login.
- [ ] Start-call double taps cannot trigger parallel client submissions; retry behavior is confirmed with backend idempotency rules before automatic retry.
- [ ] Queue position is displayed; polling, if used, stops when leaving the waiting state. Poll interval/backoff are agreed with backend.
- [ ] Cancel and callback actions are handled according to backend response.
- [ ] Agent answer leads to audible two-way audio on physical Android/iOS devices.
- [ ] Mute, speaker, and both customer/agent hang-up paths work; no microphone or listener remains active after teardown.
- [ ] Network interruption and token expiry are handled without creating an unintended second call.
- [ ] Only the customer's own history and tickets can be accessed.

## 2. Unauthenticated flow — guest / pre-login caller

### 2.1 Entry conditions and authentication

The customer opens wondr Care before logging in (for example, unable to access the banking account). The mobile app must not require Wondr Customer JWT or Staff JWT to enter this flow.

Instead, bootstrap a guest session using `POST /api/guest/session`. Swagger explicitly states that the resulting Guest Session JWT is scoped to one `callUuid`. The exact response field holding that token and how the scoped UUID is passed to `POST /api/calls` must be verified against the `GuestSessionResponse` and `StartCallRequest` schemas. Do not generate an unrelated UUID or reuse a guest token across separate calls.

As with authenticated calls, check network and microphone permission before starting the call; preferably do so before allocating the guest session if the UI allows.

### 2.2 REST API contract — guest caller

| Trigger / mobile purpose | Method & path | Credential | Request / response contract reference |
|---|---|---|---|
| Bootstrap guest caller | `POST /api/guest/session` | No Wondr account JWT required | `GuestSessionRequest` → `GuestSessionResponse`; issues Guest Session JWT |
| Start a guest call | `POST /api/calls` | Guest Session JWT | `StartCallRequest` → `StartCallResponse`; `session.callToken` documented |
| Render / refresh queue | `GET /api/calls/{uuid}/queue-position` | Guest call credential* | Path `uuid`; relevant schema `QueuePosition` |
| Cancel queued or ringing call | `POST /api/calls/{uuid}/cancel` | Guest call credential* | Path `uuid`; body and response TBD |
| Request callback | `POST /api/calls/{uuid}/callback` | Guest call credential* | Path `uuid`; relevant schema `RequestCallbackRequest`; guest eligibility/required fields TBD |
| End ongoing call | `POST /api/calls/{uuid}/hang-up` | Guest call credential* | Path `uuid`; body and response TBD |
| Issue / renew realtime session | `POST /api/calls/{uuid}/session` | Guest call credential* | Path `uuid`; `session.callToken` documented in response; exact payload TBD |
| Fetch fresh ephemeral TURN credentials | `GET /api/turn-credentials` | Authorized call credential* | Relevant schema `TurnCredentials`; query parameters / binding TBD |
| Look up guest Mini-Ticket | `POST /api/guest/tickets/lookup` | Public guest lookup; exact controls TBD | Relevant schema `LookupGuestTicketRequest`; response and verification inputs TBD |

\* Guest call credential: Guest Session JWT identifies the guest for its scoped call; Call Token is documented for signaling/continuation. Confirm operation-specific allowed credentials, including renewal and TURN, in OpenAPI. Guest caller may not consume customer self-service `/api/me/*` endpoints without the required customer authentication.

**Guest bootstrap and start-call templates (not executable payloads)**

```http
POST /api/guest/session
Content-Type: application/json

<JSON matching GuestSessionRequest>
```

```http
POST /api/calls
Authorization: Bearer <GUEST_SESSION_JWT>
Content-Type: application/json

<JSON matching StartCallRequest and respecting the guest call scope>
```

Extract guest session credentials using the verified DTO when available. On call creation, keep the actual call UUID and `data.session.callToken` returned by the backend. Do not reuse the Wondr account auth token or overwrite the app's general login session with a guest token.

### 2.3 End-to-end sequence — mobile POV

```mermaid
sequenceDiagram
    actor U as Guest customer
    participant M as React Native
    participant R as REST API
    participant S as Socket.IO / SFU
    participant A as Agent dashboard
    U->>M: Open Care from pre-login screen
    M->>M: Check connectivity and mic permission
    M->>R: POST /api/guest/session
    R-->>M: Guest Session JWT (scoped to callUuid)
    M->>R: POST /api/calls (Guest JWT)
    R-->>M: Call UUID + realtime session + Call Token
    M->>S: Connect signaling using Call Token
    loop While waiting, if polling needed
        M->>R: GET /api/calls/{uuid}/queue-position
        R-->>M: Queue position
    end
    alt Guest cancels while queued/ringing
        M->>R: POST /api/calls/{uuid}/cancel
        M->>M: Cleanup guest call state
    else Guest requests callback (if eligible)
        M->>R: POST /api/calls/{uuid}/callback
        M->>M: Show confirmed callback result
    else Agent answers
        A->>R: POST /api/calls/{uuid}/answer
        S-->>M: Answer/state notification (event TBD)
        M<<->>S: Negotiate mediasoup media (events TBD)
        M<<->>S: WebRTC audio
        S<<->>A: WebRTC audio
        opt Agent verifies guest if required
            A->>R: POST /api/calls/{uuid}/verify
        end
        alt Guest ends call
            M->>R: POST /api/calls/{uuid}/hang-up
        else Agent ends call
            A->>R: POST /api/calls/{uuid}/end
            S-->>M: Terminal notification (event TBD)
        end
        M->>M: Cleanup guest call credentials and media
        opt Guest has required ticket lookup information
            M->>R: POST /api/guest/tickets/lookup
            R-->>M: Guest ticket status
        end
    end
```

Agent verification is documented as a staff-only action against Core Banking; its exact business timing is not confirmed. The mobile app must not call that endpoint or infer that a guest session is a verified banking identity. The diagram does not prescribe a mandatory verification order.

### 2.4 Mobile execution and UI handling

| Stage / proposed UI state | Mobile responsibility | Transition condition |
|---|---|---|
| `IDLE` → `GUEST_BOOTSTRAP` | Show pre-login Care entry, check mic/network, submit guest session | Guest taps call |
| `STARTING` | Use guest JWT for start-call; keep scoped UUID and realtime session | Guest session successfully created |
| `WAITING` / `RINGING` | Show queue, cancel and eligible callback controls | Backend confirms call state |
| `CONNECTING` → `IN_CALL` | Reuse shared signaling and WebRTC services from section 1.5 | Backend and media readiness |
| `RECONNECTING` | Recover only the existing guest call using allowed continuation/renewal credentials | Network or media interruption |
| `ENDING` → `FINISHED` | Terminate or handle remote end, release resources, clear guest and Call Token | Terminal state or explicit local failure handling |
| `TICKET_LOOKUP` (optional) | Provide backend-required lookup inputs; show permitted result | Guest requests ticket status |

Do not treat guest verification by the agent as a mobile login, upgrade authorization locally, or expose authenticated history. For a new call after a guest session has finished, start a fresh guest session. On guest expiry during an active call, follow the backend's continuation/recovery protocol rather than automatically allocating another session.

### 2.5 Acceptance criteria and implementation blockers

- [ ] A user without Wondr login can open Care and bootstrap a guest session.
- [ ] The guest JWT is isolated from the account session and limited to the associated call; unrelated UUID access is rejected by the backend.
- [ ] Guest queue, cancel and eligible callback operations work with the documented credentials.
- [ ] Guest call connects to an agent with two-way audio using the same media implementation as authenticated caller.
- [ ] Staff-only verification is never initiated by mobile; guest UI does not imply verified identity or expose customer account history.
- [ ] Guest credentials and media resources are released when the call terminates; a fresh call does not reuse the previous guest session.
- [ ] Guest ticket lookup only renders backend-authorized fields and does not log sensitive lookup data.

**Contract completion checklist — applies to both sections**

| Required backend input | Why mobile needs it |
|---|---|
| Full `openapi.yaml` | Generate/validate TypeScript DTOs, required fields, endpoint-specific auth, request bodies, response status and errors |
| `GuestSessionRequest`, `GuestSessionResponse`, `StartCallRequest`, `StartCallResponse`, `CallerCall`, `RealtimeSession` | Correct guest UUID scope, token paths, call identity and lifecycle state |
| `QueuePosition`, `RequestCallbackRequest`, `EndCallRequest`, `TurnCredentials`, `IceServer` | Queue rendering, callback/end request contracts, ICE/TURN configuration; verify schema-to-operation mapping |
| `CallStatus`, `CallerType`, `CallReason`, ticket schemas and enum definitions | UI mapping, reason selection and allowed ticket actions |
| `docs/realtime-api.md` and `docs/api-contract.md` | Socket.IO path/namespace, auth, event names, ACKs, SFU transport/producer/consumer flow, remote terminal events |
| Recovery and idempotency rules | Avoid duplicate calls after timeout, know whether guest token expiry permits recovery, reconcile local and server state |
| Environment configuration | Confirm HTTPS API origin, WSS signaling origin, SFU public reachability and Android/iOS network support |

Until these dependencies are available, this document can guide feature decomposition, endpoint wiring, screen design and integration tests, but is not a substitute for the final field-level API and realtime contract. The [primary Swagger documentation](https://wondr-api.azzban.my.id/docs) takes precedence if the backend changes.
