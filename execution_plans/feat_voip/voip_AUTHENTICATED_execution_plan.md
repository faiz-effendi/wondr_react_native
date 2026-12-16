# Authenticated VoIP Execution Plan

## Design and navigation

Use the live FigCraft MCP session on `127.0.0.1:17979` to inspect the active project. In **Layar**, the **Telepon CS** shortcut beside **Receipt** in **03 Beranda** already points to **R01 Pilih keperluan**. [FigCraft project](../../design/wondr_react_native.figcraft)

Reuse R01–R02 for reason selection, R03 for waiting, R05–R07 for consent and call controls, R08 for ended calls, and R09–R10 for busy or failed calls. Reuse the green report number card and its copy action from R11–R12 when an agent creates a report. Return authenticated callers to **Beranda** and pre-login guests to **Bantuan**.

If the MCP session needs to be reattached, use the existing control port. Start the app and the MCP process separately in PowerShell.

```powershell
& "D:\APLIKASI\FigCraft\figcraft.exe" --control 17979 --automation-read-root "C:\w\design" "C:\w\design\wondr_react_native.figcraft"
& "D:\APLIKASI\FigCraft\figcraft-cli.exe" mcp --attach 17979
```

## Training customer authentication

- First sign-in uses **Nomor HP** and **Kata sandi**. The app sends them to core-sim with the existing per-install `device_id`. Trim the phone field and preserve the password as entered. Keep **Bantuan** available from Login.
- After credential sign-in, offer biometric enrollment on compatible devices. Store the refresh token in an authenticated SecureStore item. Subsequent sign-ins offer credentials and biometrics. Biometric sign-in reads the protected token and refreshes it before opening Beranda. [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- Keep the access token in memory and serialize refresh requests. Use the response expiry and store each rotated refresh token on biometric-enabled devices. An invalid refresh or missing biometric key sends the user back to credential sign-in. Network failures remain retryable. Local lock preserves the biometric option. Explicit logout revokes the refresh token when reachable and clears the local session.

| Core-sim path | JSON request | Bare JSON success response |
| --- | --- | --- |
| `POST /wondr/auth/login` | `{ phone, password, device_id }` | `{ access_token, token_type, expires_in, refresh_token }` |
| `POST /wondr/auth/refresh` | `{ refresh_token, device_id }` | The same response with a rotated refresh token |
| `POST /wondr/auth/logout` | `{ refresh_token }` | `{ revoked: true }` |

Use the hosted core-sim at `https://wondr-core.azzban.my.id`. The VoIP backend verifies RS256 Customer JWTs using the issuer's JWKS. These routes and DTOs were checked against backend commit `d6bcac2`. [Core-sim auth handlers](https://github.com/AzzBAN/wondr-call-cs-backend/blob/d6bcac2a4e074b9ac1bc9806aa3e594cb87b8a29/core-sim/app.ts#L249-L323) · [JWT verifier](https://github.com/AzzBAN/wondr-call-cs-backend/blob/d6bcac2a4e074b9ac1bc9806aa3e594cb87b8a29/src/gateways/wondr-auth/jwks-wondr-token-verifier.ts)

## VoIP lifecycle

| Operation | Credential | Expected behavior |
| --- | --- | --- |
| `POST /api/calls` | Customer JWT | Send `{ callReason }`. Read the `201` caller summary and realtime `session`. |
| `GET /api/calls/{uuid}/queue-position` | Call Token | Read queue state when signaling is unavailable. |
| `POST /api/calls/{uuid}/cancel` | Call Token | Cancel while queued or ringing. |
| `POST /api/calls/{uuid}/hang-up` | Call Token | End an ongoing call. |
| `POST /api/calls/{uuid}/session` | Call Token for renewal. Customer JWT for authenticated rejoin or expired-token recovery. | Replace the realtime session and refresh ICE credentials. |
| Socket.IO `session.signalingPath` | Call Token in `auth.token` | Reuse the existing signaling and WebRTC implementation. |

Check microphone permission before sending the call request. Keep the selected reason and original caller mode on retry. On a confirmed start `401`, refresh the Customer JWT and retry once. On `409` with `details.activeCallUuid`, rejoin with the Customer JWT. The server verifies that the call belongs to the same customer and device. Show the active-call message when the server supplies no UUID. [Hosted OpenAPI](https://wondr-api.azzban.my.id/docs/openapi.yaml) · [Backend routes](https://github.com/AzzBAN/wondr-call-cs-backend/blob/d6bcac2a4e074b9ac1bc9806aa3e594cb87b8a29/src/routes/call.routes.ts) · [Call ownership and duplicate protection](https://github.com/AzzBAN/wondr-call-cs-backend/blob/d6bcac2a4e074b9ac1bc9806aa3e594cb87b8a29/src/use-cases/call.use-cases.ts#L304-L325)

Use server events for connected, recording consent, and report creation. The agent should see `LOGGED_IN` for a customer call. Keep authenticated history, callback, and transaction-context features outside this implementation. [Realtime contract](https://github.com/AzzBAN/wondr-call-cs-backend/blob/d6bcac2a4e074b9ac1bc9806aa3e594cb87b8a29/docs/realtime-api.md)

## Acceptance

- Run TypeScript and an Android bundle build. Exercise sign-in, refresh rotation, logout, biometric cancellation, and invalidation with controlled responses.
- Verify customer and guest token routing, microphone refusal, duplicate-call recovery, cancel and hang-up, and return navigation from both entry points.
- With a test agent and a physical Android device, verify real biometric sign-in, two-way audio before and after reconnect, consent, and the ended screen with and without a report number.
