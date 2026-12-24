# PROGRESS (handoff for any new session)

Project: Emarvision (Next.js 16, MongoDB/Mongoose, Better Auth, Cloudinary, Nodemailer, next-intl, Vercel).
Branch: launch/fixes (NEVER merge/push to main without owner approval; Vercel may deploy main live).
Goal: fix every AUDIT.md item (red/orange/yellow) in small batches, then hand over to client.

## Working rules
- Read AUDIT.md and AGENTS.md first. Write a short plan and WAIT for approval before editing.
- Do NOT run git add/commit/push. The owner commits.
- Never read or print .env/.env.local values or any secret.
- Non-ASCII files (messages/*.json, Bangla/Arabic/Hindi text): never write with PowerShell Get-Content/Set-Content/Out-File/redirect (it corrupted encoding before). Use apply_patch only. Do not touch messages/ unless the batch says so.
- Keep success response shapes, status codes and URLs unchanged. No new dependencies without approval.
- Save usage: do not print whole files; read only the needed ranges (rg, line ranges).
- After each batch run: npm run lint, npm test, npm run build.

## Decisions (defaults until client answers)
Service application + inquiry only (no product sale); SAR, Saudi Arabia; payment = bank transfer + pay-later only; no booking slots; no customer accounts; no analytics; 5 locales kept; legal text = drafts with [CLIENT_INPUT], needs lawyer/client approval.

## Done (committed on launch/fixes)
B0 backup; B1 test alias loader + quote route generic error; B2 deps (cross-spawn, semver; minimatch 11 skipped, dev-only);
B3 admin image upload hardening (4MB, magic bytes, no SVG, generic provider errors);
B4 security headers (CSP Report-Only, HSTS 1y no preload); messages/*.json encoding restored (UTF-8);
B5a admin validation: products, categories, service-configs, bulk-images, upload;
B5b admin validation: clients, projects, inquiries.

## Done (continued)
B5c admin validation: applications, policies, company; seed returns 404 in production.
B6a admin route authorization static test; B6b page-level admin guard (requireAdminPage); B6c auth/session/setup/price tests (mock-based).
Auth review: cookies httpOnly+sameSite=lax, signup disabled, min password 8, session 7d, trustedOrigins ok (emarvision.com).
B7 safeLog (PII masking in logs). B8 private documents: 300s signed URLs, admin delete (per-document deletedAt), cleanup scripts (dry-run default, NOT yet run), ApplicationUpload TTL index removed (orphan records now persist; revisit in B17).
Next: B10 duplicate-submit/idempotency.

## Done (continued)
B10 duplicate-submit/idempotency: ApplicationWizard keeps a UUID for an unchanged submitted payload, sends it on retry, and guards while submitting; Application stores a no-default optional idempotency key/hash/response snapshot behind the named unique sparse index; duplicate/concurrent requests replay the stored 201 response without another email; key reuse with different submitted information returns 409; upload-claim contention polls for the winning application and otherwise returns a processing 409; rollback filters by the request's own tracking-code claim. Added mock tests for repeated key, concurrency, changed information, create failure/retry, and upload claim contention. No migration or DB command was run. `src/app/lib/db.js` does not override Mongoose `autoIndex` or `autoCreate`; the installed Mongoose defaults both to true, so after connecting to a DB, model setup can automatically create declared collections and indexes. For production, create `applications_idempotencyKey_unique` manually before deploy; see the B10 handoff/report for the exact command and autoIndex caveat.

## Done (continued)
B9 secrets hygiene: audited all local/remote-tracking refs and tags for suspicious filenames and secret patterns without printing values; verified client/server secret boundaries and environment variable coverage; normalized `.env.example` to empty values with purpose/requiredness comments; confirmed actual env files are ignored and `.env.example` is tracked. No secret values or personal information recorded. Rotate any credentials later confirmed to have been live in an exposed history entry; see the B9 handoff report for pattern findings. No history rewrite performed.

## Known leftovers (added)
Auth/rate-limit/cookies verified only with mocks: re-check on the live HTTPS deployment (B31). requestAddress() trusts first x-forwarded-for (check proxy/CDN). Set a strong admin password before launch. Real test-DB integration tests are planned in B19.

B31 DB index check: আগে `db.applications.getIndexes()` দিয়ে `idempotencyKey_1` থাকলে তার `unique` ও `sparse` option যাচাই করতে হবে। এটি সঠিক unique+sparse index হলে একই key pattern-এ নতুন নামের index যোগ করার চেষ্টা না করে maintenance window-তে DBA-র মাধ্যমে পুরনো index drop করে `applications_idempotencyKey_unique` নামে তৈরি ও যাচাই করতে হবে; ভুল option থাকলে আগে duplicate/legacy data ও impact পরীক্ষা করে তারপর অনুমোদিত DB change করতে হবে। কোনো index drop/create এই batch-এ চালানো হয়নি।

## Known leftovers (added)
No test runs the REAL ensurePolicies filter for [CLIENT_INPUT] clauses (loader remaps the module to a mock). Behavior was verified by reading the code. Revisit in B19/B25.

## Remaining batches (after B5c)
B6 auth/authorization tests (test DB guard *_test) | B7 PII/log audit | B8 private documents (signed URLs, deletion, retention) |
B10 duplicate-submit/idempotency | B11 404/error/loading UX | B12 SEO | B13 a11y/RTL/i18n (+ MANUAL_TEST.md) | B14 email | B15 contact/policy links |
B16 admin gaps (applications CSV, admin users, audit log) | B17 pagination/limits | B18 caching/images | B19 integration tests | B20 code cleanup |
B21 CI/monitoring | B22 country/currency/VAT | B25 legal/company info (drafts only) | B29 README/docs | B31 launch checklist.

## Done (continued)
B11a public 404/error/loading UX: added localized not-found and public error states for en/ar/bn/hi/id; Arabic direction follows the existing locale layout. Added locale catch-all that calls `notFound()` for unknown public paths, with no route changes to existing locale pages; `/admin` bypass and `/api` matcher exclusion remain intact. Global error has context-free retry/home fallback and no error details. Loading UI lives under services and track only, not at locale root, so async invalid application IDs can return 404 before streaming. Added status-copy, safe-error, catch-all, route-isolation and loading-placement tests. Verification: lint, tests (83/83), build passed. Production HTTP HTML check confirmed localized 404 copy for `/ar|bn|hi|id|en/abc-test`, `lang="ar" dir="rtl"` for Arabic, 404 for invalid `/en/apply/...`, and 200 for `/en` and `/admin/login`. Browser visual review remains outstanding. B11b admin UX remains separate.
B11a follow-up: replaced unsupported `bg-primary` utility with the existing `bg-brand` CTA style, including hover/focus/transition/reduced-motion/mobile states. Global error imports `globals.css` so its button styles are available. Locale-external 404 pages such as `/admin/abc` still need review in B11b.

## Known leftovers for the client handoff
minimatch moderate advisory (dev/lint only; npm audit --omit=dev = 0);
public `/api/products` and its client-side category/search/load-more flow remain unbounded; cap/pagination needs a coordinated follow-up so no matching catalog items disappear (B17b follow-up); bulk image update and client delete are not transactional;
service-config productId has no format check; CSP is Report-Only; client-IP source for rate limit unverified on Vercel (check proxy/CDN);
Codex tests use mocks, no live DB/SMTP/Cloudinary run yet; manual browser QA not yet done.

## B11b admin UX (continued)
Sub-step 3: confirmed all destructive delete/remove actions before execution; cancellation prevents changes and delete failures show safe feedback. Added policy empty state, server-matching title/section/clause validation, and service editor empty/limit checks for packages, documents, fields, choice options and gallery uploads. Protected admin server pages now have generic retry boundaries; client-loaded Applications, application detail, Company and Policies also have retry actions. Added tests for cancel behavior, retry UI, removal guards and validation. Verification: `npm run lint` passed; `npm test` passed (95/95); `npm run build` passed. No API response, URL, DB, public page, messages or dependency changes.
Sub-step 2: added pending/success/error feedback for product save, category creation, client save (one-time session flash after redirect), project creation/status, application updates, policy saves, inquiry status and product offer/visibility actions. Save controls are disabled while pending; status controls restore their previous value on failures. Admin UI maps 401/403/413 to the requested fixed messages. Added regression checks. Verification: `npm run lint` passed; `npm test` passed (91/91); `npm run build` passed. No API response, URL, DB, public page, messages or dependencies changed.
উপ-ধাপ ১: admin UI-তে 400/409 validation/conflict বার্তা সীমিতভাবে রাখা, অন্য অপ্রত্যাশিত server/network error generic করা; login-এ একক credential বার্তা এবং 429 অপেক্ষার বার্তা যোগ করা; `/admin/[...slug]`-এ admin guard-এর পরে admin 404 দেখানো হয়েছে। `adminUiErrors.test.js`-এ safe-status mapping, login message ও catch-all guard পরীক্ষা যোগ হয়েছে। API response, URL, DB, public পেজ, messages বা dependency বদলানো হয়নি। যাচাই: `npm run lint` সফল; `npm test` 88/88 সফল; `npm run build` সফল।

## B12a Public SEO
Added five-locale homepage title, description and OG/Twitter image alt copy in `messages/*.json`; configured `https://www.emarvision.com` once in `src/app/lib/seo.js`; added canonical, hreflang, Open Graph and Twitter metadata for localized home/service pages. Service metadata/page lookup follows the public service API visibility and active-status rules; DB failures use safe fallback behavior. Track/apply are noindex. Removed the route-level services loading boundary so a server-side `notFound()` can retain a real 404 response; the service client keeps its own loading UI. Added SEO/status regression tests. Verified targeted tests: 9/9 pass. Live invalid `/en/services/__batch12a_invalid_service__` returned HTTP 200 before the local fix. The initial local verification was blocked by an incomplete installed dependency state; after a later reinstall outside this B12a attempt, tests and build completed successfully. No package manifest/lockfile changes, DB/environment reads or writes, or git index/remote changes were made during B12a.

## B12b Sitemap and structured data
Added a request-time `/sitemap.xml` route with all five locale homepages and only visible services having an active service config; DB failures return the homepage URLs, and request-time generation lets newly active services appear without a deployment. Added `/robots.txt` to disallow `/admin` and `/api` and link the sitemap; track/apply are not disallowed. Added Organization JSON-LD using the existing Emarvision brand, site URL and tracked logo, plus Service JSON-LD from visible service data only. JSON-LD serialization escapes `<`, `>` and `&`. Added sitemap, robots, structured-data and serialization tests. Verification: `npm run lint` passed; `npm test` passed (103/103); `npm run build` passed and reports `/sitemap.xml` as dynamic. No new dependencies, DB writes, environment reads by us, or git staging/commit/push.

## B13a i18n
Added `Solutions.fromPrice` and `Solutions.contactPrice` to ar/bn/hi/id; moved public track/apply labels, contact-form feedback, and service/apply fallback copy into messages. Added a test for identical keys across all five locale files. Admin copy and honeypot behavior are unchanged. Verification: `npm run lint` passed; `npm test` passed (104/104); `npm run build` passed.

## B13b RTL and accessibility
Replaced physical direction-sensitive utility classes in public/shared surfaces (including admin SearchInput) with logical positioning/spacing. Email, phone, tracking codes and bank identifiers use LTR direction. Added a shared visible keyboard focus indicator and removed outline-suppressing classes in touched public/admin forms; connected public form errors and field labels, named search/menu/password/policy icon controls, added document upload labels and service-image alt fallback, and reduced narrow-screen overflow in application/tracking views. Admin changes are limited to labels, button names and focus; no admin translations or RTL layout changes. Honeypot field name, autocomplete and tab exclusion remain unchanged. Added public accessibility/RTL regression tests. Verification: `npm run lint` passed; `npm test` passed (107/107); `npm run build` passed. Not browser-verified: actual keyboard traversal, screen-reader announcements, contrast at rendered sizes, and RTL/mobile visual overflow; browser page was not shared. `MANUAL_TEST.md` remains for the next batch.

## B13c Manual browser QA checklist
Created `MANUAL_TEST.md` with B1–B13 browser checks for five locales, mobile/RTL/keyboard, public application/upload/double-submit/tracking/inquiry/email, read-only admin checks, 404, sitemap and robots. It starts with a warning that local may use a real database and limits all data-changing steps to an isolated TEST environment, synthetic TEST data and TEST mailbox/files; it contains no secrets and instructs testers not to modify/delete real customer, policy or document data. No application code changed. Browser execution remains pending because no browser page was shared.

## B14a Application email reliability
Failure logs now include only a generic reason (no record ID, email, name, message or SMTP values). SMTP sends retry at most once and only for connection-stage failures (`CONN`); auth/delivery failures are not retried. Missing `ADMIN_NOTIFY_EMAIL` emits a warning, and admin-notification failure no longer changes a successfully delivered customer-email status. Application submission remains successful independently of background email delivery. Added mock-transport retry/no-retry tests; no live email sent. Verification: `npm run lint`, `npm test` (109/109), and `npm run build` passed.

## B14b Email setup documentation
Added `docs/EMAIL_SETUP.md` with email-related environment variable names and purposes only, the default-off stage notification behavior, admin resend steps, and an SPF/DKIM/DMARC checklist that requires exact DNS values from the email provider. No code, environment files, credentials, or DNS records changed.

## B15–B16 handoff (current)
B0–B15, B16a (applications CSV export) and B16b (admin user list/deactivate) are complete and committed; latest earlier report: `npm test` 125/125, lint and build passed. B16c(a) adds the AuditLog model, best-effort after-response writer, and successful-event logging for application stage/payment changes, document deletion, both CSV exports, admin activate/deactivate, and all existing admin DELETE handlers. B16c(b) adds the admin-only read-only paginated API/page, fixed 50-item maximum, current admin display name/email with ID fallback, sidebar link, and loading/empty/error states. Verification: `npm run lint`, `npm test` (132/132), and `npm run build` passed. No new dependency, install, migration, real-database test, response/URL change, or git staging/commit/push. Work remains on `launch/fixes` in this folder; never read `.env` or secrets; use `apply_patch` for Bangla/Arabic/Hindi files.

## B17a Inquiry export and index handoff
Inquiry export now caps results at 5,000, reports HTTP 413 with a clear message, reuses `escapeCsvCell`, includes UTF-8 BOM and `Cache-Control: no-store`; the existing CSV column names/order and URL remain unchanged. Its UI fetches and displays the server error. Added non-unique Inquiry indexes `{ createdAt: -1 }` and `{ status: 1, createdAt: -1 }` for unfiltered export/list and status-filtered list ordering; added AuditLog `{ createdAt: -1, _id: -1 }` for deterministic newest-first pagination. `src/app/lib/db.js` has no `autoIndex`/`autoCreate` override; installed Mongoose defaults both to true, so application DB connection/model setup may automatically create schema indexes/collections. No config was changed and no DB was connected by this batch. Before production rollout, DBA should inspect `db.inquiries.getIndexes()` and `db.auditlogs.getIndexes()` for equivalent indexes, then create if absent: `db.inquiries.createIndex({ createdAt: -1 }, { name: "inquiries_createdAt_desc" })`; `db.inquiries.createIndex({ status: 1, createdAt: -1 }, { name: "inquiries_status_createdAt_desc" })`; `db.auditlogs.createIndex({ createdAt: -1, _id: -1 }, { name: "auditlogs_createdAt_id_desc" })`. Commands were not run; no unique index was added. Product/service pagination remains for the next batch.

## B17b Admin list pagination
Admin products, services and clients now use 20-row server-side pagination after their existing database filters/search; search terms remain regex-escaped, totals cover all matching records, and sorting has `_id` tie-breakers. Pagination links preserve active filters; search changes reset to page 1; invalid/out-of-range pages resolve safely, and deleting the only row on a later page navigates to the previous page. Product bulk-cover selection retains its existing choices through a narrow ID/title/cover projection. `/api/products` and `Categories.jsx` are unchanged; their complete client-side filter/load-more behavior remains unbounded and needs coordinated future paging to avoid hiding eligible items. Verification: `npm run lint` passed; `npm test` passed (139/139); `npm run build` passed. No new dependency, migration, database connection, public API behavior change, or git staging/commit/push.

## B21a GitHub Actions CI
Added a GitHub Actions workflow for pushes and pull requests that runs `npm ci`, `npm run lint`, `npm test` (unit tests only), and `npm run build` on Node.js 24. Workflow permissions are limited to `contents: read`; no deployment, integration-test step, secrets, environment variables, or database/service URI is configured. B19a integration testing is deferred; verification against a real database remains outstanding.

## B22+B23 launch copy and pricing
Launch-facing copy across en/ar/bn/hi/id now describes service applications rather than product purchases. The public 88-product statistic and product-count copy are removed; payment messaging says that available payment options are shown during application, and the Trust section no longer displays secure-checkout/payment logos. Product-license, instant-delivery, invoice, and refund FAQ entries are no longer rendered; the visible FAQ is limited to payment options. Homepage metadata and footer copy no longer claim product sales or digital delivery. Solutions retain the same six numeric amounts and now use `SAR — 0,000` formatting, with a quote-based final-price note and no VAT claims. Existing JSON-LD and application-email templates contained no active payment-provider/product-sale claims and were left unchanged; no payment implementation, DB, policy seed, or dependency changed.

## B26b Payment groundwork (MPGS not enabled)
New applications no longer receive the `deferred`/Pay later option: quote and submit paths accept bank transfer only, the wizard can show an inquiry link when a priced service has no enabled customer payment method, and the service editor no longer exposes Pay later or MPGS activation; saving Payment settings clears those two flags. Free and quote-requested applications keep their existing no-payment behavior. Existing Application records and legacy method values are unchanged; no migration or database operation was run. Payment statuses/transitions are centralized and include `cancelled`; admin status filtering uses the same status list. MPGS remains unavailable to customers. Before B26c, configure env names `MPGS_WEBHOOK_SECRET` and `MPGS_API_VERSION` (names only; no values read) and verify the latest official MPGS documentation version before implementing the adapter.

## B26c MPGS Hosted Checkout start and payment correction
Admin payment status changes now apply only to bank transfers. A mistakenly marked paid bank transfer can be reset to pending only after UI confirmation; the existing payment-status audit event records paid -> pending and verification metadata is cleared. Server-side PATCH rejects every manual onlineCard status change. Added test-only Hosted Checkout initiation using official REST API version 100 fields, a fresh <=40-character order ID for each attempt, server-calculated stored SAR amount, server-only successIndicator persistence, and a response limited to session ID and Checkout SDK script URL. Card is offered only with MPGS_CHECKOUT_ENABLED=true, complete MPGS env, version 100, and a test/sandbox/uat host; production hosts are rejected by the code. Checkout return/cancel is not payment verification and never changes status to paid. CSP remains Report-Only and adds the configured MPGS origin for script/connect/frame/form; `.env.example` contains MPGS variable names only. Gateway requests were mocked; no live gateway or database was contacted. Live payment verification and any live enablement remain deferred to a later batch.
