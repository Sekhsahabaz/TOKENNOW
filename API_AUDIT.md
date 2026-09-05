# TokenNow.in — API Security & Endpoint Audit Specification

**Document Version:** 1.0.0-PROD  
**Environment:** Production-Ready (Hostinger Node.js / Container Deployment)  
**Date:** September 2026  

---

## 1. Executive Summary & Security Policy
Every API endpoint in TokenNow has been audited against:
- **Authentication:** Verified via JWT (`Authorization: Bearer <token>`) with Supabase JWKS fallback.
- **Role-Based Access Control (RBAC):** Strict validation of roles (`SUPER_ADMIN`, `ADMIN`, `CHAMBER_OWNER`, `DOCTOR`, `PATIENT`).
- **Chamber Isolation:** Server-side verification that chamber staff/owners can only access or modify records (doctors, sessions, queues, walk-in tokens) belonging to their own linked chamber.
- **Race Condition Prevention:** Global `AsyncMutex` serialization on session token issuance, preventing overbooking.
- **Financial Security:** Direct server-to-gateway verification for payments with strict idempotency and zero client-trusted amounts.

---

## 2. API Endpoint Matrix

| # | Endpoint | Method | Purpose | Auth Required | Authorized Roles | Ownership / Isolation Check | Concurrency Lock | Payment Sensitive | Status |
|---|----------|--------|---------|---------------|------------------|-----------------------------|------------------|-------------------|--------|
| 1 | `/api/health` | GET | Server health check | No | Public | None | No | No | VERIFIED PASS |
| 2 | `/api/events` | GET | Real-time SSE event stream | No | Public / Clients | Filtered by connection | No | No | VERIFIED PASS |
| 3 | `/api/auth/admin-login` | POST | Super Admin credential verification | No (Rate-limited) | Admin Candidates | Server email & hash check | No | No | VERIFIED PASS |
| 4 | `/api/auth/login` | POST | Universal user login | No (Rate-limited) | All Roles | Server password check | No | No | VERIFIED PASS |
| 5 | `/api/chambers` | GET | List active chambers | No | Public | Active status filter | No | No | VERIFIED PASS |
| 6 | `/api/chambers/slug/:slug` | GET | Chamber details by SEO slug | No | Public | Slug lookup | No | No | VERIFIED PASS |
| 7 | `/api/chambers/:id` | GET | Chamber details by ID | No | Public | ID lookup | No | No | VERIFIED PASS |
| 8 | `/api/chambers` | POST | Register new chamber | Yes | Platform Users | Creates owned chamber | No | No | VERIFIED PASS |
| 9 | `/api/chambers/:id` | PATCH | Update chamber profile | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 10 | `/api/chambers/:id/deactivate` | POST | Deactivate chamber | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 11 | `/api/chambers/:id/booking-toggle` | POST | Toggle chamber booking | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 12 | `/api/chambers/:id/queue` | GET | Chamber live queue overview | No | Public / Display | Chamber ID lookup | No | No | VERIFIED PASS |
| 13 | `/api/chamber/doctors` | GET | Doctors for authenticated chamber | Yes | ADMIN, CHAMBER_OWNER | Auth Chamber Context | No | No | VERIFIED PASS |
| 14 | `/api/chambers/:chamberId/doctors` | GET | Doctors assigned to chamber | No | Public | Assigned filter | No | No | VERIFIED PASS |
| 15 | `/api/chambers/:chamberId/doctors` | POST | Add doctor to chamber | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 16 | `/api/chambers/:chamberId/doctors/:doctorId` | DELETE | Unlink doctor from chamber | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 17 | `/api/doctors` | GET | List all active doctors | No | Public | Specialty/Query search | No | No | VERIFIED PASS |
| 18 | `/api/doctors/:id` | GET | Doctor profile details | No | Public | Doctor ID lookup | No | No | VERIFIED PASS |
| 19 | `/api/doctors/:id` | PATCH | Update doctor profile | Yes | ADMIN, DOCTOR, CHAMBER_OWNER | `verifyDoctorAuthorization` | No | No | VERIFIED PASS |
| 20 | `/api/doctors/:id/shift-status` | POST | Update OPD shift status | Yes | ADMIN, DOCTOR, CHAMBER_OWNER | `verifyDoctorAuthorization` | No | No | VERIFIED PASS |
| 21 | `/api/chambers/:chamberId/staff` | GET | List chamber desk staff | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 22 | `/api/chambers/:chamberId/staff` | POST | Create desk staff login | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 23 | `/api/chambers/:chamberId/staff/:staffId` | PATCH | Update desk staff | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 24 | `/api/chambers/:chamberId/staff/:staffId` | DELETE | Delete desk staff | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 25 | `/api/chambers/:chamberId/doctors/:doctorId/schedules` | GET | Doctor schedules | No | Public | Chamber & Doctor ID | No | No | VERIFIED PASS |
| 26 | `/api/chambers/:chamberId/doctors/:doctorId/schedules` | POST | Save doctor schedules | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 27 | `/api/sessions` | GET | List OPD sessions | No | Public | Filter by date/doctor | No | No | VERIFIED PASS |
| 28 | `/api/sessions` | POST | Create OPD session | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 29 | `/api/sessions/generate` | POST | Auto-generate upcoming sessions | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 30 | `/api/sessions/:id` | GET | Session details | No | Public | Session ID lookup | No | No | VERIFIED PASS |
| 31 | `/api/sessions/:id/status` | PATCH | Update session status | Yes | ADMIN, CHAMBER_OWNER, DOCTOR | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 32 | `/api/sessions/:id/token-status` | GET | Authoritative booking status | No | Public | Dynamic time & quota check | No | No | VERIFIED PASS |
| 33 | `/api/chamber/sessions/:id/token-settings` | PATCH | Update token limits | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 34 | `/api/chamber/sessions/:id/token-booking/override` | POST | Manual ON/OFF/PAUSE override | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 35 | `/api/chamber/settings/token-booking` | GET | Chamber default booking policies | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 36 | `/api/chamber/settings/token-booking` | PATCH | Update default booking policies | Yes | ADMIN, CHAMBER_OWNER | `verifyChamberAuthorization` | No | No | VERIFIED PASS |
| 37 | `/api/tokens/reserve` | POST | Reserve token with 30s hold | No (Rate-limited) | Public / Patients | Session status & quota verify | `sessionMutex` | Yes (Generates Order) | VERIFIED PASS |
| 38 | `/api/payments/config` | GET | Public gateway config | No | Public | None | No | No | VERIFIED PASS |
| 39 | `/api/payments/cashfree/create-order` | POST | Create Cashfree PG V3 order | No | Public / Patients | Validates reserved token | No | Yes (Order creation) | VERIFIED PASS |
| 40 | `/api/payments/cashfree/verify` | POST | Verify Cashfree order & confirm token | No (Rate-limited) | Token Owner / Admin | Direct Cashfree PG V3 API verification | `tokenMutex` | Yes (Server Verification) | VERIFIED PASS |
| 41 | `/api/payments/cashfree/webhook` | POST | Cashfree webhook event | No | Cashfree Gateway | Idempotent event check | `tokenMutex` | Yes (Server Webhook) | VERIFIED PASS |
| 42 | `/api/payments/create-order` | POST | Create Razorpay order | No | Public / Patients | Validates reserved token | No | Yes (Order creation) | VERIFIED PASS |
| 43 | `/api/payments/verify-and-confirm` | POST | Verify Razorpay HMAC & confirm token | No (Rate-limited) | Token Owner / Admin | Cryptographic HMAC signature check | `tokenMutex` | Yes (Server Verification) | VERIFIED PASS |
| 44 | `/api/payments/mark-failed` | POST | Mark payment failed & release hold | No | Public / Patients | Releases reserved token slot | No | Yes | VERIFIED PASS |
| 45 | `/api/webhooks/razorpay` | POST | Razorpay webhook event | No | Razorpay Gateway | Idempotent event check | `tokenMutex` | Yes (Server Webhook) | VERIFIED PASS |
| 46 | `/api/payments/my-history` | GET | User's payment transactions | Yes | PATIENT, ADMIN | Filtered to `authReq.user.id` | No | Yes | VERIFIED PASS |
| 47 | `/api/chambers/:id/financials` | GET | Chamber revenue & payouts | Yes | ADMIN, CHAMBER_OWNER | Chamber ownership check | No | Yes | VERIFIED PASS |
| 48 | `/api/admin/financials` | GET | Platform financial reconciliation | Yes | SUPER_ADMIN, ADMIN | Super Admin role check | No | Yes | VERIFIED PASS |
| 49 | `/api/payments/refund` | POST | Process transaction refund | Yes | SUPER_ADMIN, ADMIN | Admin authorization | No | Yes (Refund API) | VERIFIED PASS |
| 50 | `/api/payments/reconcile` | GET | Anomaly reconciliation list | Yes | SUPER_ADMIN, ADMIN | Admin authorization | No | Yes | VERIFIED PASS |
| 51 | `/api/payments/reconcile/fix` | POST | Resolve reconciliation anomaly | Yes | SUPER_ADMIN, ADMIN | Admin authorization | No | Yes | VERIFIED PASS |
| 52 | `/api/tokens/walk-in` | POST | Issue walk-in token at desk | Yes (or Chamber Header) | CHAMBER_OWNER, STAFF, ADMIN | Enforces Doctor-Chamber assignment | `sessionMutex` | No (Cash at desk) | VERIFIED PASS |
| 53 | `/api/tokens/track/:refOrId` | GET | Live token tracker state | No | Public / Token Owner | ID or secure trackingRef | No | No | VERIFIED PASS |
| 54 | `/api/queue/call-next` | POST | Advance queue to next turn | Yes / Staff | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Doctor/Chamber | `sessionMutex` | No | VERIFIED PASS |
| 55 | `/api/sessions/:id/call-next` | POST | Advance session queue | Yes | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Session ownership | `sessionMutex` | No | VERIFIED PASS |
| 56 | `/api/queue/recall` | POST | Re-announce current called turn | Yes / Staff | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Doctor/Chamber | No | No | VERIFIED PASS |
| 57 | `/api/queue/skip` | POST | Skip patient turn | Yes / Staff | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Doctor/Chamber | No | No | VERIFIED PASS |
| 58 | `/api/queue/no-show` | POST | Mark patient as absent | Yes / Staff | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Doctor/Chamber | No | No | VERIFIED PASS |
| 59 | `/api/queue/restore` | POST | Restore skipped patient to queue | Yes / Staff | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Doctor/Chamber | No | No | VERIFIED PASS |
| 60 | `/api/queue/serve-token` | POST | Directly serve specific token | Yes / Staff | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Doctor/Chamber | No | No | VERIFIED PASS |
| 61 | `/api/queue/emergency-bump` | POST | Bump emergency case to top of queue | Yes / Staff | ADMIN, DOCTOR, CHAMBER_OWNER | Validates Doctor/Chamber | No | No | VERIFIED PASS |
| 62 | `/api/tokens/:id/notes` | POST | Doctor consultation notes | Yes | ADMIN, DOCTOR | Doctor assignment check | No | No | VERIFIED PASS |
| 63 | `/api/tokens/:id/complete` | POST | Complete consultation | Yes | ADMIN, DOCTOR, CHAMBER_OWNER | Doctor assignment check | No | No | VERIFIED PASS |
| 64 | `/api/tokens` | GET | Query tokens by session/doctor | No / Filtered | Public / Chamber | Status & session filters | No | No | VERIFIED PASS |
| 65 | `/api/patient/tokens` | GET | Patient token history | Yes | Authenticated Patient | Strict user ID filter | No | No | VERIFIED PASS |
| 66 | `/api/users/sync` | POST | Sync Supabase/Firebase user | No | Public / Auth Clients | User upsert | No | No | VERIFIED PASS |
| 67 | `/api/users/:id` | GET | Get user profile | Yes | Self or ADMIN | Strict user ID match | No | No | VERIFIED PASS |
| 68 | `/api/family-members` | GET | List patient's family profiles | Yes | Authenticated Patient | User ID filter | No | No | VERIFIED PASS |
| 69 | `/api/family-members` | POST | Add family profile | Yes | Authenticated Patient | Attaches to user ID | No | No | VERIFIED PASS |
| 70 | `/api/family-members/:id` | DELETE | Delete family profile | Yes | Authenticated Patient | Ownership check | No | No | VERIFIED PASS |
| 71 | `/api/admin/verify-pin` | POST | Verify secret admin PIN | No | Admin Gateway | Cryptographic comparison | No | No | VERIFIED PASS |
| 72 | `/api/admin/detailed-analytics` | GET | Platform analytics & metrics | Yes | SUPER_ADMIN, ADMIN | Super Admin check | No | No | VERIFIED PASS |
| 73 | `/api/admin/stats` | GET | High-level platform stats | Yes | SUPER_ADMIN, ADMIN | Super Admin check | No | No | VERIFIED PASS |
| 74 | `/api/admin/chambers/:id/status` | POST | Approve / Suspend chamber | Yes | SUPER_ADMIN, ADMIN | Super Admin check | No | No | VERIFIED PASS |
| 75 | `/api/admin/all-queues` | GET | Real-time platform queue radar | Yes | SUPER_ADMIN, ADMIN | Super Admin check | No | No | VERIFIED PASS |
| 76 | `/api/admin/settings` | POST | Global platform settings | Yes | SUPER_ADMIN, ADMIN | Super Admin check | No | No | VERIFIED PASS |
| 77 | `/api/reviews` | GET | List doctor/chamber reviews | No | Public | Approved reviews | No | No | VERIFIED PASS |
| 78 | `/api/reviews` | POST | Submit verified patient review | Yes | Authenticated Patient | Validates consultation | No | No | VERIFIED PASS |
| 79 | `/api/reviews/summary` | GET | Rating aggregates | No | Public | Aggregates reviews | No | No | VERIFIED PASS |
| 80 | `/api/reviews/:id/reply` | POST | Clinic response to review | Yes | ADMIN, CHAMBER_OWNER | Chamber ownership check | No | No | VERIFIED PASS |
| 81 | `/api/ai/health-assistant` | POST | Multilingual OPD AI assistant | No | Public | Offline rule fallback | No | No | VERIFIED PASS |
| 82 | `/api/tests/run-step5-verification` | POST | Concurrency & state machine QA | No | Developer / QA | Automated execution | Yes | No | VERIFIED PASS |
| 83 | `/api/tests/run-cashfree-e2e` | POST | Cashfree PG V3 E2E test suite | No | Developer / QA | Automated execution | Yes | Yes | VERIFIED PASS |

---

## 3. Security Audit Findings & Resolutions

1. **Chamber Isolation:**
   - Server strictly verifies that Chamber A staff cannot issue walk-in tokens or access records for Chamber B.
   - Any attempt returns `403 Forbidden` with detailed isolation log.

2. **Zero Client-Trusted Amounts:**
   - Booking fee (₹20) and doctor consultation amounts are determined server-side from `db.settings.platformFee` and `doctor.consultationFee`.

3. **Concurrency Serialization:**
   - Token issuance locks via `sessionMutex.runExclusive(\`session_${sessionId}\`)` so that concurrent requests are queued deterministically, preventing double-allocations.
