# Guest Report History Execution Plan

## Goal

Guests can open **Bantuan → Laporan ke CS → Cek laporan** and look up a report with the number they received from CS and the mobile number recorded when CS opened it. The call-ended screen displays the original report number from `ticket_created` as **Nomor laporan**.

## API integration

Use the existing HTTP client to call the public `POST /api/guest/tickets/lookup` endpoint. Submit JSON with the trimmed `ticketNumber` and `phone`. Both values are required. The contract permits 1–30 characters for the report number and 1–20 for the phone number. Preserve the guest’s phone formatting for backend normalization, including common Indonesian formats with `08`, `62`, or `+62` prefixes. The request requires no authentication. [Hosted OpenAPI](https://wondr-api.azzban.my.id/docs/openapi.yaml)

An unknown report, a phone mismatch, and a report with no recorded phone all produce the same `404` result. The backend returns the customer-safe detail projection and filters the event history for guest access. The app keeps the lookup inputs in screen state and clears them on success or exit. [Backend lookup and detail projection](https://github.com/AzzBAN/wondr-call-cs-backend/blob/d6bcac2a4e074b9ac1bc9806aa3e594cb87b8a29/src/use-cases/ticket.use-cases.ts)

## Screens and behavior

| FigCraft frame | App behavior |
| --- | --- |
| T01 Cek laporan | Show **Nomor laporan** and **Nomor HP**. Use a phone keypad for the second field and explain that it is the number CS recorded. Disable **Cek laporan** until both fields contain a value. |
| T02 Data laporan terisi | Enable **Cek laporan**. The report-number keyboard action moves focus to the phone field. |
| T03 Mencari laporan | Keep both values visible and disable edits and submissions while the request is pending. |
| T04 Detail laporan | Render progress from `stage` and `stageLabel`, and show the response's report number, subject, category, status, and dates. Show **Target selesai** when `slaDueAt` is present and **Ringkasan penyelesaian** when `resolutionNotes` has text. |
| T05 Contoh laporan tidak ditemukan | Use a separate prototype example to demonstrate a lookup that returns `404`. The app derives this state directly from the API result. |
| T06 Laporan tidak ditemukan | Show “Periksa nomor laporan dan nomor HP, lalu coba lagi.” Keep both values visible and editable. **Ubah nomor** focuses the report-number field. |

Show public events newest first in **Riwayat pembaruan** and format dates and times in WIB. Derive the event title from its type and status and display the actual `message` when present. Show an empty state if the backend returns no events. The message in the T04 mockup is sample content. [Event response contract](https://wondr-api.azzban.my.id/docs/openapi.yaml)

For `400`, ask the guest to review both fields. For `429`, explain the temporary limit and disable retry for the interval supplied in `Retry-After`. Allow a manual retry for connection, timeout, or server errors while preserving the inputs. Back from detail opens an empty lookup form. Back from the form returns to **Bantuan** and discards the lookup state.

Use the existing Wondr screen header, pill button, icon library, typography, and color tokens. Build the form, progress indicator, and timeline in React Native. The flow requires zero image exports. [FigCraft reference](../../design/wondr_react_native.figcraft)

## Cleanup and acceptance

- Remove the previous attempt’s local backend checkout, generated migration, and frontend report-code and receipt wiring. The released feature uses the existing service and schema.
- Run the TypeScript check. Exercise the guest entry point, required fields, exact request payload, loading, correction, retry, and back navigation.
- Cover `400`, `404`, `429`, a network failure, and an API server error. For a success fixture, verify the customer-visible fields, optional dates and notes, and event ordering. Confirm that the call-ended screen displays the ticket number from signaling.
- Check the updated FigCraft frames and verify that the project includes no additional backend service, dependency, or exported image for this feature.
