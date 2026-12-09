# Emarvision project notes

## Project shape

- Next.js App Router, JavaScript/JSX, React, Tailwind CSS v4 and MongoDB.
- Public pages live under `src/app/[locale]` and use `next-intl`.
- Admin pages live under `src/app/admin`; the protected layout checks the Better Auth session.
- Application data uses Mongoose in `src/app/lib/db.js`. Better Auth uses the native MongoDB client separately.
- Existing product data remains in `products`. Service-specific management data lives in `serviceconfigs` and is linked by the string `productId`.

## Main collections

- `products`: existing catalog records. Do not change this collection for service management.
- `categories`: optional product/service category names and slugs.
- `inquiries`: public contact/inquiry records.
- `clients`: admin CRM client records.
- `projects`: internal client project records.
- `policies`: admin-edited policy content.
- `serviceconfigs`: service-only configuration. It contains separate `description`, `documents`, `pricing`, `applicationForm`, `payment`, and `tracking` sections. Each section has its own `enabled` flag. Localized content uses `{ en, ar, bn, hi, id }` objects.
- Better Auth manages its own auth collections; the reset route explicitly references `user` and `session`.

## Theme and languages

- Dark mode is the default. Light mode is selected by `html[data-theme="light"]` and saved in localStorage by `ThemeToggle`.
- Brand tokens are defined in `src/app/globals.css`: `brand`, `brand-light`, and `ink`.
- Existing dark Tailwind classes are remapped for light mode by the CSS theme selectors. New admin UI should keep using the existing class pattern and test both themes.
- Public locales are `en`, `ar`, `bn`, `hi`, and `id`. Arabic is RTL. The admin panel remains English-only, while service content has five-language tabs.

## Service management rules

- Do not modify existing product fields or product records.
- Every service-management API must call `requireAdmin()` and validate request data on the server.
- Service configs are created lazily when a service is opened and can also be created safely with `npm run migrate:service-configs`.
- Gallery uploads reuse the existing admin Cloudinary image upload route. The service config validator accepts only HTTPS Cloudinary image URLs.
- Customer application, private document upload, bank-transfer/deferred payment and tracking now use the flow described in the Customer applications and tracking section below. MPGS card processing is intentionally not part of this phase.

## Handoff: Service Management implementation (2026-12-09)

### What is implemented

- Admin-only Services listing with a Manage entry for each product whose `itemType` is `service`.
- Per-service manager with six independently enabled and saved sections: Description, Documents, Pricing, Application Form, Payment, and Tracking.
- Localized editable text uses `{ en, ar, bn, hi, id }`; the admin interface itself is English.
- Description includes localized name/short and full descriptions, Cloudinary gallery uploads, FAQ editing/reordering, and Active/Draft/Hidden status.
- Documents supports localized name/description, required/optional, permitted file types and maximum size, plus editing/reordering.
- Pricing supports base/old price, currency, optional VAT/extra fee, tiers, contact-for-price mode, and a live calculated preview.
- Application Form supports the requested field types, localized labels/placeholders/options, required flags, ordering, and a language-selectable admin preview.
- Payment stores enabled payment methods, full/deposit settings, and bank-transfer information. MPGS credentials/processing are not implemented.
- Tracking stages are configurable and reorderable, with customer-visibility switches. Defaults are Received, Documents Review, In Process, and Completed.
- Opening a service creates a default config if missing. An idempotent migration command is also available.
- This is configuration only: no public service detail pages, customer forms/uploads, payment processing, or customer tracking UI were added.

### Implementation files

- `src/app/lib/models/ServiceConfig.js`: Mongoose model and section-oriented schema for `serviceconfigs`.
- `src/app/lib/serviceConfigDefaults.js`: localized defaults and default tracking stages.
- `src/app/lib/serviceConfigValidation.js`: server-side validation and normalization for saved config sections.
- `src/app/api/admin/service-configs/[productId]/route.js`: protected GET/PUT API; requires `requireAdmin()` and validates updates.
- `src/app/admin/(protected)/services/page.js`: Services list.
- `src/app/admin/(protected)/services/[productId]/page.js`: manager route.
- `src/app/admin/(protected)/services/[productId]/ServiceConfigEditor.jsx`: six-tab editor, save/status feedback, form preview and pricing preview.
- `src/app/admin/(protected)/services/loading.js`, `error.js`, `[productId]/loading.js`, `[productId]/error.js`: loading and error boundaries for the service screens.
- `src/Components/admin/Sidebar.jsx`: adds the Services navigation entry.
- `scripts/migrate-service-configs.mjs`: safe-to-rerun migration; adds missing configs without writing to product records.
- `package.json`: adds `npm run migrate:service-configs`.
- `next.config.mjs`: limits the experimental build worker CPU count to 1 because the default parallel build exhausted memory in the observed environment.
- `src/app/admin/(protected)/policies/PolicyEditor.jsx`: a narrow ESLint suppression was added for an existing lint diagnostic; the file also had unrelated pre-existing local changes. Review its diff carefully and do not discard user changes.
- `PROJECT_NOTES.md`: project and handoff notes.

Other already-modified files visible in the working tree (`src/Components/Stats.jsx`, `src/app/[locale]/page.js`, `src/app/admin/(protected)/products/page.js`, `src/app/api/admin/policies/route.js`, and `src/app/globals.css`) had pre-existing user changes. They are not part of the Service Management implementation; preserve them.

### Checks and open items

- `npm run lint` passed after the implementation.
- `npm run build` passed after setting the build CPU count to 1. Before that adjustment, the default worker count ran out of memory during static generation. Build output also reported the existing dynamic `headers()` usage on a protected admin route; this did not fail the build.
- A Node smoke check of defaults and section validators passed. No browser-based end-to-end walkthrough or live MongoDB migration was performed.
- Run `npm run migrate:service-configs` only when ready to create missing `serviceconfigs` in the database configured by the current environment. It is idempotent, but was not run during implementation.
- Manually verify admin access, service list/manage routes, create/update/reload persistence for every tab, toggle behavior, FAQ/document/tier/form/stage add-edit-delete-reorder operations, upload flow, validation/error messages, form preview language switching, pricing arithmetic, and light/dark readability.
- Confirm the intended admin credentials/role behavior in the actual deployment. The current Better Auth config enables email/password sign-up and does not disable sign-up; the `/api/auth/[...all]` handler forwards requests to Better Auth. Therefore the public email sign-up endpoint appears enabled. `requireAdmin()` was not changed; inspect its current policy before deployment because it only checks for an authenticated session in the reviewed implementation, not an explicit admin role. No auth behavior was modified as part of this feature.
- No additional package installation was needed for the implementation; Mongoose and existing upload dependencies were already available.

## Public service catalog integration (2026-12-09)

- `scripts/activate-visible-service-configs.mjs` is an idempotent migration for visible services. Missing configs are intentionally not created by this migration; public endpoints treat missing config as active and fall back to product data.
- Public service listing and detail read only description, gallery, FAQs, public document requirements and pricing fields. Payment, application form and tracking are excluded from public API responses.
- The service detail route is `/[locale]/services/[productId]`; service cards link there. Products retain their existing card behavior.
- Service pricing uses config when enabled. VAT and extra fee are added to card/detail prices; package services show the minimum package price. Contact mode replaces the number with a localized contact label.
- Request Details dispatches `product-inquiry`; ContactForm listens, displays the service/product title, and submits a validated service reference through `/api/inquiries`.
- Database inventory before public integration: 90 products records (52 products, 38 services), all 90 visible; one service config (productId 89, Active), and 37 visible services without configs. ProductId 89 is titled `test 1` and has no cover image. The migration changed no existing config status.
- No browser end-to-end checks were run. Public/API/admin behavior still needs manual verification in a browser, including locale fallback/RTL and inquiry visibility in admin detail/list.

## Customer applications and tracking (2026-12-09)

- Added `src/app/lib/models/Application.js` with service/pricing snapshots, localized applicant data, form-answer snapshots, document metadata, payment state, stage history, and indexes.
- Added `src/app/lib/applicationPricing.js`; final amount, VAT, fee, and deposit are calculated server-side.
- Added `src/app/api/applications/route.js` with server validation, a honeypot, rate limiting, pricing recomputation, consent requirement, tracking code creation, and quote-request handling.
- Added `src/app/api/track/route.js`; it checks tracking code plus applicant phone/email and returns customer-visible stage history only.
- Added `src/app/lib/rateLimit.js` (process-local rate limiting; a distributed store is still needed for multi-instance deployments).
- Checks run: `npm run lint` passed after the endpoint work; `npm run build` passed. No database, browser, upload, payment, or end-to-end test was run.
- This section was an interim checkpoint; the later implementation notes below supersede it.

## Customer-side application implementation (2026-12-09)

This section supersedes the earlier customer-side work-in-progress checklist. MPGS is deliberately excluded from this phase; customers see only enabled bank transfer and pay-later options.

- `src/app/lib/models/Application.js`: service, package and complete price snapshots; answer labels/types; applicant contact and locale; private document metadata; tracking code; history; payment status and verification.
- `src/app/lib/models/ApplicationUpload.js`: short-lived anonymous upload ownership records. The customer receives only a random upload ID; an HttpOnly SameSite cookie binds it to that browser session. Submission claims each upload once and rejects records from another owner/service or already-consumed uploads.
- `src/app/api/application-uploads/route.js`: separate customer upload handler. It limits upload rate/body/file size, checks PDF/JPEG/PNG magic bytes, checks each service document requirement, then uploads server-side to Cloudinary as `authenticated`. Files use randomized IDs and are never returned through public APIs.
- `src/app/lib/cloudinarySignedUrl.js` and `src/app/api/admin/applications/[id]/document/route.js`: create a signed Cloudinary delivery URL only after `requireAdmin()` and after verifying the asset belongs to that application. Assets are stored as authenticated raw/image resources. Cloudinary's delivery signature follows its documented signed URL format.
- `src/app/lib/applicationPricing.js`, `src/app/api/applications/quote/route.js`, and `src/app/api/applications/route.js`: server-owned VAT/fee/deposit quote, form answer validation, consent/honeypot/rate checks, safe payment method allowlist, tracking code issuance and upload ownership validation. Contact-for-price and disabled pricing create a quote request instead of a payment.
- `src/Components/ApplicationWizard.jsx` and `src/app/[locale]/apply/[productId]/page.js`: localized five-step applicant flow, generated from the public-safe schema, with upload progress, server quote, bank details/slip and success tracking code.
- `src/Components/TrackerForm.jsx`, `src/app/[locale]/track/page.js`, `src/app/api/track/route.js`, `src/Components/Navbar.jsx`, and `src/Components/Footer.jsx`: locale-aware tracking form/links. The tracking API returns only configured customer-visible stages and notes, and uses a uniform not-found response for invalid code/contact.
- `src/Components/admin/ApplicationsList.jsx`, `src/Components/admin/ApplicationDetails.jsx`, `src/app/admin/(protected)/applications/`, and `src/app/api/admin/applications/`: protected filters/search/pagination, application snapshot/history display, admin-only signed document links and stage/payment review. All new admin routes use `requireAdmin()`.
- `src/app/admin/(protected)/page.js` and `src/Components/admin/Sidebar.jsx`: database-derived application KPIs and Applications navigation.
- Service section status copy is based on each section's enabled/status configuration. Bank transfer and pay later may be live; online card is explicitly not available. Inquiry list/detail show saved service name with legacy fallback.
- `.env.example` documents the existing environment variable names plus Cloudinary credentials needed for private uploads. No secrets are committed; no new npm package was added.
- Rate limiting is currently process-local. Use a shared limiter for multi-instance/production deployments if a consistent global quota is required.
- Official Cloudinary references: [authenticated and signed delivery URLs](https://cloudinary.com/documentation/delivery_url_signatures), [access control for media](https://cloudinary.com/documentation/control_access_to_media), and [authenticated uploads](https://cloudinary.com/documentation/upload_images).
- Checks: `npm run lint` and `npm run build` were run after implementation. No browser-based end-to-end run, MongoDB persistence walkthrough or live Cloudinary upload/download was performed; those still require the checklist in the handoff.