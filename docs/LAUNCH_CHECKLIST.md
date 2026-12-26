# Launch checklist

এই নথি `AUDIT.md`-এর Phase 1–4, roadmap ও delivery checklist-এর বর্তমান অবস্থা মিলিয়ে লেখা। `PLAYBOOK.md` নেই। “শেষ” মানে নথি/code কাজ শেষ—live service অনুমোদন বা পরীক্ষা শেষ, এমন নয়।

## বর্তমান code অনুযায়ী admin ও upload নোট

| বিষয় | বর্তমান অবস্থা | হাতে যাচাই |
|---|---|---|
| Owner/admin | সব admin route-এ admin session লাগে। `isOwner: true` stored user-ই owner; user-management-এর create/activate/deactivate/remove action owner-only। Admin Users পেজে owner আলাদা দেখা যায়। | client TEST/staging-এ Owner account দিয়ে Admin Users খুলে Owner label দেখবেন; non-owner session দিয়ে একই action দিলে 403 আসে কি না দেখবেন। |
| প্রথম login-এ password বদল | Owner-এর Admin Users flow-তে তৈরি নতুন non-owner admin-এর stored `mustChangePassword: true` flag বসে। Flag থাকা পর্যন্ত admin page/API ও বাকি auth endpoint বন্ধ; password change সফল হলে server flag `false` করে। Owner ও পুরোনো admin আটকায় না। | client temporary password দিয়ে login করে শুধু `/admin/settings/security` খুলবেন; password বদলের আগে অন্য admin page/API/auth endpoint 403 বা security redirect, change-এর পরে নতুন password দিয়ে login ও admin access যাচাই করবেন। |
| Popup/confirmation | `ConfirmDialog` এখন client/project/inquiry/product delete, offer remove, bulk-cover overwrite এবং seed error-এ ব্যবহৃত। Cancel/Esc action চালায় না; API failure হলে inline/dialog error দেখায়। | client প্রতিটি popup-এ Cancel ও Esc চাপবেন—কোনো DELETE/upload/seed হবে না; Confirm চাপলে একবার action হবে; ইচ্ছাকৃত failure-এ error দেখা যাবে। |
| Admin ছবি upload | JPEG, PNG, WebP ও GIF-এর magic bytes যাচাই হয়; file/request limit 4 MB/4.5 MB; প্রতি পাশে সর্বোচ্চ **6000px**। dimension পড়া না গেলে reject হয়; SVG গ্রহণ হয় না। | client TEST/staging-এ চার format-এর 6000×6000 গ্রহণ, 6001px এক পাশে reject, malformed/মাপ-পড়া-যায়-না file reject এবং successful response-এ আগের `{ url }` shape আছে কি না যাচাই করবেন। |

## ১. Audit-এর আইটেমভিত্তিক অবস্থা

### Phase 1: Project inventory (AUDIT §1–7)

| আইটেম | অবস্থা | প্রমাণ | কে করবে |
|---|---|---|---|
| Framework/runtime, route/API, model ও env-name inventory | শেষ | `AUDIT.md` §2–7; `src/app/`, `package.json`; `.env.example`-এ শুধু নাম | আমি |
| Public service catalogue | আংশিক | `src/app/[locale]/page.js`, `src/app/api/services/[productId]/route.js`; live data এখনো প্রমাণ নয় | client |
| Anonymous application, inquiry ও admin CRM | আংশিক | application/inquiry routes, admin pages; mock tests আছে, live DB/Cloudinary/SMTP walkthrough নেই | client |
| Product order/checkout ও customer account | বাকি (বর্তমান service-only scope-এ দরকার নেই) | order/cart/customer route/model নেই; `PROGRESS.md` B22+B23 scope | client |
| Legal content ও company facts | আংশিক | `src/app/lib/policies.js`, `POLICY-PREPUBLICATION.md`; client input ও আইনগত অনুমোদন বাকি | আইনজীবী |
| Audit-এ নথিভুক্ত পুরোনো test failure | শেষ (পুরোনো baseline) | `AUDIT.md` §10 ছিল 2 pass/1 fail; বর্তমান `PROGRESS.md` B26d(b)-তে 172/172, B26d(c)-তে 173/173 | আমি |

### Phase 2: ফিচার ও পণ্যের গ্যাপ

| আইটেম | অবস্থা | প্রমাণ | কে করবে |
|---|---|---|---|
| Auth, admin guard, validation ও নিরাপদ error handling | শেষ (source/mock coverage); live auth বাকি | `PROGRESS.md` B5–B7, B11b; `test/`; `src/app/lib/requireAdmin.js` | আমি |
| Upload hardening ও private document access | আংশিক—কোড আছে; Cloudinary live access/retention যাচাই বাকি | `PROGRESS.md` B3/B8; `src/app/api/application-uploads/`; cleanup script চালানো হয়নি | client |
| Double-submit/idempotency | আংশিক—কোড ও mock test শেষ; production index যাচাই বাকি | `PROGRESS.md` B10, B31; `src/app/lib/models/Application.js` | client |
| Rate limit/proxy IP, CSP ও security headers | আংশিক—কোড আছে; Vercel-এ পরীক্ষা বাকি | `PROGRESS.md` B4/B31; `next.config.mjs`; CSP Report-Only, forwarded IP assumption অযাচাইকৃত | client |
| Dependency advisory review | আংশিক | `PROGRESS.md`-এ minimatch moderate dev/lint advisory; production omit-dev audit 0 বলা আছে | আমি |
| Test coverage ও browser/accessibility verification | আংশিক | mock tests; `MANUAL_TEST.md`; keyboard/screen reader/contrast/RTL visual এখনও হাতে দেখা হয়নি | client |

### Phase 3: Security, privacy ও code review

| আইটেম | অবস্থা | প্রমাণ | কে করবে |
|---|---|---|---|
| Build/lint/CI | আংশিক—CI workflow আছে, সর্বশেষ নির্দিষ্ট commit-এর gate চালাতে হবে | `.github/workflows/`; `PROGRESS.md` B21a; B26d(c)-তে build চালানো হয়নি | আমি |
| Env নাম ও deployment values | আংশিক—নাম নথিভুক্ত, Vercel value/validity যাচাই হয়নি | `.env.example`, `AUDIT.md` §7 | client |
| Domain, HTTPS, headers/HSTS/CSP/CORS | বাকি—deployed response দেখা হয়নি | `next.config.mjs`, `AUDIT.md` Deploy readiness | client |
| DB backup, restore drill, access/retention | বাকি | `AUDIT.md` Deploy readiness; repo-তে backup/restore প্রমাণ নেই | client |
| Monitoring/alerting ও incident owner | বাকি | AUDIT-এ tracker/alerting evidence নেই; `package.json` | client |
| Migration/runbook | আংশিক—scripts আছে, production SOP/rollback নেই | `scripts/`, `AUDIT.md` Deploy readiness | client |
| Legal policies, company, retention ও processor disclosures | বাকি | `POLICY-PREPUBLICATION.md`, `src/data/policy-seed.json` | আইনজীবী |

### Phase 4: Code quality, performance, deployment ও launch roadmap

| আইটেম | অবস্থা | প্রমাণ | কে করবে |
|---|---|---|---|
| Source audit ও prioritised report | শেষ | `AUDIT.md` Phase 4/status | আমি |
| Live service/browser evidence | বাকি | `AUDIT.md` বলেছে source-only audit; `MANUAL_TEST.md` এখনো unchecked | client |
| Client-এর business/payment/legal সিদ্ধান্ত | বাকি | `AUDIT.md` client questions; `PROGRESS.md` defaults | client |

### AUDIT-এর বাকি সারি (Phase 2–4)

| আইটেম | অবস্থা | প্রমাণ | কে করবে |
|---|---|---|---|
| Booking/schedule/availability | প্রযোজ্য নয় (বর্তমান সিদ্ধান্ত) | `PROGRESS.md`-এ booking slot নেই | client |
| FAQ, contact ও inquiry | আংশিক—কোড আছে, আসল mail/recipient পরীক্ষা বাকি | `PROGRESS.md` B22+B23/B14; `src/app/api/inquiries/route.js`; `MANUAL_TEST.md` | client |
| 404/500, loading/error ও retry UX | আংশিক—কোড/test আছে, browser যাচাই বাকি | `PROGRESS.md` B11a/B11b; `src/app/[locale]/error.js`; `MANUAL_TEST.md` | client |
| Responsive/mobile, RTL, keyboard/a11y/contrast | আংশিক—কোড আছে; rendered যাচাই বাকি | `PROGRESS.md` B13b/c; `MANUAL_TEST.md` | client |
| SEO metadata, sitemap, robots, structured data | আংশিক—implementation শেষ, live URL/visual search preview যাচাই বাকি | `PROGRESS.md` B12a/B12b; `src/app/sitemap.js`; `src/app/robots.js` | client |
| Analytics ও consent | প্রযোজ্য নয় (বর্তমান সিদ্ধান্ত) | `PROGRESS.md` Decisions: analytics নেই; AUDIT roadmap §3 | client |
| Locale/currency/VAT | আংশিক—৫ locale ও SAR copy আছে; legal/tax/business confirmation দরকার | `PROGRESS.md` B13a/B22+B23; `src/i18n/routing.js`; `src/app/lib/models/ServiceConfig.js` | client |
| Secret exposure ও hygiene | আংশিক—repo hygiene reviewed; live/previously exposed credential হলে rotation owner-এর কাজ | `PROGRESS.md` B9; `.env.example` (নামমাত্র) | client |
| XSS/CSRF/SSRF ও request security | আংশিক—review/mock coverage; deployed origin/proxy ও negative live check বাকি | `PROGRESS.md` B4–B7/B31; `next.config.mjs`; `test/` | আমি |
| Cookie/session policy | আংশিক—httpOnly, sameSite, secure production rule code-এ; HTTPS-এ browser যাচাই বাকি | `PROGRESS.md` auth review/B31; `src/app/lib/auth.js` | client |
| Login limit ও trusted proxy/client IP | আংশিক—rate limit code আছে; Vercel forwarded-IP behavior অযাচাইকৃত | `PROGRESS.md` B31; `src/app/api/auth/[...all]/route.js` | client |
| Log privacy/PII masking | শেষ (code/mock scope) | `PROGRESS.md` B7; `src/app/lib/safeLog.js`; tests | আমি |
| Code quality: বড় component, duplicate logic, hardcoded values, style/error handling | আংশিক—static observation রয়ে গেছে; সব refactor launch blocker নয় | `AUDIT.md` Phase 4 “Code quality”; `src/Components/ApplicationWizard.jsx`; `src/Components/Categories.jsx` | আমি |
| Public catalogue pagination, caching ও DB scale/metrics | আংশিক—admin paging/export fix; public list unbounded, cache/metrics সিদ্ধান্ত ও profiling বাকি | `PROGRESS.md` B17a/B17b; `src/app/api/products/route.js`; AUDIT “Performance ও scalability” | client |
| ছবি ও bundle/load | আংশিক—Next Image কিছু জায়গায়; Cloudinary gallery unoptimized; bundle মাপা হয়নি | `src/Components/ServiceDetail.jsx`; `next.config.mjs`; `package.json` | আমি |
| README ও deploy/runbook | আংশিক—B29 README/admin guide আছে; backup/rollback operational runbook বাকি | `PROGRESS.md` B29; `README.md`; `docs/` | আমি |
| CI/CD | শেষ—CI workflow যোগ হয়েছে; remote Vercel/GitHub deployment settings যাচাই আলাদা | `PROGRESS.md` B21a; `.github/workflows/` | client |
| Error monitoring/incident response | বাকি | `AUDIT.md` Deploy readiness; monitoring provider evidence নেই | client |
| Migration/run scripts ও rollback SOP | আংশিক—script আছে, production execution নির্দেশনা নেই; কোনো script নিজে চালাবেন না | `scripts/`; `AUDIT.md` Deploy readiness | client |

### Roadmap — প্রতিটি কাজ

| Roadmap কাজ | অবস্থা | প্রমাণ | কে করবে |
|---|---|---|---|
| Launch blocker: product sale আছে কি না; থাকলে order/cart/checkout/refund/fulfilment | বাকি, তবে অনুমোদিত scope service application + inquiry | `PROGRESS.md` decision; AUDIT roadmap §1 | client |
| Service online payment: gateway, webhook, reconciliation/receipt/refund | আংশিক—MPGS code ও mock coverage; sandbox/live পরীক্ষা ও অনুমোদন বাকি | `PROGRESS.md` B26b–B26d(c); `src/app/lib/paymentState.js` | client |
| Dependency audit resolution | আংশিক | `PROGRESS.md` known leftovers | আমি |
| Admin image upload hardening | শেষ (4 MB file/request guard, magic bytes, JPEG/PNG/WebP/GIF, প্রতি পাশে 6000px; live upload যাচাই বাকি) | `src/app/lib/adminImageValidation.js`, `src/app/api/admin/upload/route.js`, `test/adminImageValidation.test.js` | আমি (code); client (TEST/live check) |
| Security headers/HTTPS/proxy assumptions | আংশিক | `PROGRESS.md` B4/B31 | client |
| API error/validation/admin negative tests | শেষ (নথিভুক্ত code/mock batch) | `PROGRESS.md` B5–B7, B11b; `test/` | আমি |
| Legal policy/company/retention disclosures | বাকি | `POLICY-PREPUBLICATION.md` | আইনজীবী |
| Backup/restore, DB least privilege/network/retention | বাকি | AUDIT roadmap §1; DB operator evidence নেই | client |
| Current-tree build/lint, E2E ও production-like smoke | আংশিক | CI আছে; mock suite আছে; live service check নেই; B26d(c) build বাদ | client |
| Catalogue/export pagination, schema standardization, UX, SEO | আংশিক/শেষ: export ও admin pagination, SEO/UX code শেষ; public catalogue unbounded | `PROGRESS.md` B11–B17b, B12a/b; public `/api/products` এখনও unbounded | আমি |
| Email production delivery | আংশিক | `PROGRESS.md` B14a/b; mock transport, real mailbox নয় | client |
| A11y/mobile/RTL browser check | আংশিক | `PROGRESS.md` B13b/c, `MANUAL_TEST.md` | client |
| Error monitoring/incident response | বাকি | AUDIT Deploy readiness | client |
| Customer accounts, booking, analytics, performance, refactor/TypeScript | বাকি—প্রয়োজন/সিদ্ধান্তসাপেক্ষ | AUDIT roadmap §3 | client |

### Delivery checklist — AUDIT-এর সব delivery item

| Delivery item | অবস্থা | প্রমাণ | কে করবে |
|---|---|---|---|
| Scope ও payment/business সিদ্ধান্ত | আংশিক—service-only default আছে, client sign-off বাকি | `PROGRESS.md` Decisions; AUDIT questions | client |
| Product-sale completeness (যদি sale scope হয়) | বাকি/এই scope-এ নয় | order API/model নেই | client |
| Terms/Privacy/Refund ও company legal তথ্য অনুমোদন | বাকি | `POLICY-PREPUBLICATION.md` | আইনজীবী |
| Vercel env, domain ও production deploy | বাকি | `.env.example` নামমাত্র; remote settings দেখা হয়নি | client |
| TLS/HTTPS, headers, redirects যাচাই | বাকি | deployed response evidence নেই | client |
| DB backup schedule ও restore পরীক্ষা | বাকি | repo evidence নেই | client |
| Indexes—বিশেষত idempotency ও নতুন list indexes—পরীক্ষা/প্রয়োজনে তৈরি | বাকি | `PROGRESS.md` B10/B17a/B31; কোনো DB command চালানো হয়নি | client |
| Owner চিহ্নিত, অনুমোদিত admin account ও strong password | আংশিক—`isOwner`/owner-only management ও admin guard code-এ আছে; live account/password যাচাই বাকি | `src/app/lib/auth.js`, `src/app/lib/requireOwner.js`, `src/app/api/admin/users/route.js`, `src/app/admin/(protected)/users/AdminUsers.jsx` | client |
| প্রথম login-এ temporary password বদল | শেষ—owner-created non-owner admin-এর server flag ও guard আছে; live smoke বাকি | `src/app/api/admin/users/route.js`, `src/app/lib/requireAdmin.js`, `src/app/lib/requireAdminPage.js`, `src/app/api/auth/[...all]/route.js` | আমি (code); client (live smoke) |
| Shared popup ও popup failure feedback | code-এ শেষ; click/Cancel/Esc/failure live যাচাই বাকি | `src/Components/admin/ConfirmDialog.jsx`, সংশ্লিষ্ট admin action components | আমি (code); client (TEST/live check) |
| TEST-only browser/flow walkthrough | বাকি | `MANUAL_TEST.md`; সব check pending | client |
| Setup/reset-admin production-এ বন্ধ নিশ্চিত করা | code অনুযায়ী শেষ; deployed route smoke বাকি | `src/app/api/admin/setup/route.js`, `src/app/api/admin/reset-admin/route.js`—production-এ 404 | client |
| MPGS বন্ধ রাখা, sandbox/live readiness আলাদা যাচাই | code অনুযায়ী default-off; live gateway test বাকি | `src/app/lib/paymentState.js`, `PROGRESS.md` B26b–B26d(c) | client |

## ২. Launch দিনের ধাপ

নিচের ক্রমে কাজ করুন। প্রতিটি ধাপের প্রমাণ `MANUAL_TEST.md` বা secure deployment record-এ লিখুন; secret মান কোনো docs/chat/log-এ লিখবেন না।

| ক্রম | production handoff ধাপ | কে করবে | সহজ যাচাই |
|---:|---|---|---|
| ১ | **Database backup নিন এবং restore পরীক্ষা করুন।** Provider-এর production snapshot/backup নিন; আলাদা TEST/staging DB-তে restore করুন। | client | Restore করা DB-তে প্রয়োজনীয় application/auth data পড়ে, backup timestamp ও retention দেখা যায়, এবং production DB-তে কোনো write হয়নি—এগুলো লিখিতভাবে মিলান। |
| ২ | **দরকারি index inventory/maintenance করুন।** আগে existing indexes দেখুন; সমতুল্য থাকলে duplicate নয়। না থাকলে অনুমোদিত maintenance window-তে Application idempotency unique+sparse এবং Inquiry/AuditLog list indexes তৈরি করুন। | client/DBA | `getIndexes()`-এর ফল, unique+sparse option, নাম ও query/list smoke ফল সংরক্ষণ করুন। এই docs task-এ কোনো DB command চালানো হয়নি। |
| ৩ | **Owner চিহ্নিত ও admin account প্রস্তুত করুন।** Stored `isOwner: true` account একটিই নির্ধারণ করুন; owner-এর Admin Users flow-তে নতুন admin বানান—server নিজে `mustChangePassword: true` বসাবে। | client | Owner দিয়ে Owner label ও management action দেখুন; নতুন admin-এর temporary password দিয়ে login করে security settings ছাড়া অন্য page/API/auth endpoint blocked দেখুন; password বদলের পরে নতুন login ও সব admin access pass করুন। |
| ৪ | **Environment variable-এর নাম মিলান—মান নয়।** Required/optional নামগুলো secure Vercel UI-তে মিলান: `MONGODB_URI`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_BASE_URL`, `ADMIN_SETUP_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `DOCUMENT_RETENTION_DAYS`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ADMIN_NOTIFY_EMAIL`, `EMAIL_INQUIRY_AUTOREPLY`, `EMAIL_NOTIFY_CUSTOMER_STAGE`, `INQUIRY_RESPONSE_TIME`, `MPGS_CHECKOUT_ENABLED`, `MPGS_ENVIRONMENT`, `MPGS_API_BASE_URL`, `MPGS_API_VERSION`, `MPGS_MERCHANT_ID`, `MPGS_API_PASSWORD`, `MPGS_WEBHOOK_SECRET`, `NODE_ENV`। | client | Secure UI-তে Production scope ও required/optional presence মিলেছে লিখুন; কোনো value copy/export করবেন না। `ADMIN_SETUP_SECRET` development-only guard হিসেবে বিবেচনা করুন; production setup/reset route deployed HTTP check-এ 404 হতে হবে। |
| ৫ | **TEST data সরান।** চলমান test-এর synthetic application, test-domain email/phone, TEST files/mailbox ও staging-only records আলাদা করে মুছুন; real customer record স্পর্শ করবেন না। | client | Known TEST application আর query/list/export/track-এ নেই—এই ফল এবং deletion scope নথিভুক্ত করুন। Backup/restore ধাপের আগে data মুছবেন না। |
| ৬ | **Merge ও deploy করুন।** CI green ও review/owner approval-এর পরে `launch/fixes` থেকে অনুমোদিত `main` merge করুন; deploy শেষ হলে smoke check করুন। | client/owner | Merge commit, CI run, deployed URL, login, one safe read-only admin page এবং public home/health smoke-এর link/record রাখুন। এই docs task থেকে merge করা হবে না। |
| ৭ | **Rollback প্রস্তুত ও প্রয়োজনে চালান।** deployment failure বা smoke regression হলে আগের known-good Vercel deployment/approved revert ব্যবহার করুন; নতুন migration থাকলে তার reverse plan আগে নিশ্চিত করুন। | client/owner | Rollback-এর পরে public/admin smoke পুনরায় pass, error state কমেছে, এবং কোন deployment/commit-এ ফিরেছেন তা record করুন। |

**Popup ও ছবি handoff check:** deployment-এর আগে TEST/staging-এ delete/remove/overwrite/seed popup-এ Confirm ছাড়া action না হওয়া, Cancel/Esc-এ no-op, failure message দেখা; এবং JPEG/PNG/WebP/GIF-এ 6000px boundary ও unreadable dimensions rejection যাচাই করুন।

## ৩. Mock বনাম আসল service যাচাই

**Mock/unit test:** এখানে gateway, mail transport, DB বা external upload service নকল করা হয়। এগুলো logic—validation, idempotency, payment reconciliation branches, retry/error handling—পরীক্ষা করে; credentials, DNS/TLS, DB index/permission, email deliverability, Cloudinary access বা MPGS merchant configuration প্রমাণ করে না। `PROGRESS.md`-এর test counts এই শ্রেণির evidence; সংখ্যা batch-ভেদে বদলায়।

**আসল service:** আলাদা অনুমোদিত TEST/staging environment ও synthetic data-তে একে একে MongoDB write/read/index/restore, Cloudinary upload/signed access, TEST mailbox delivery, Vercel HTTPS/headers এবং MPGS sandbox checkout/webhook/return পরীক্ষা করুন। কোনো live payment নেবেন না। `MANUAL_TEST.md`-এ ফল লিখুন; কোনো TEST environment/mailbox না থাকলে ধাপ skip করে “পরীক্ষা হয়নি” লিখুন।

## বাকি কাজ—দায়িত্ব অনুযায়ী

### আমার বাকি
- Current tree-র lint/build/test gate-এর ফল নথিভুক্ত করা; production deploy-এর আগে CI ফল দেখা।
- Dependency advisory এবং public catalogue pagination/cache/performance পর্যবেক্ষণ; প্রয়োজন হলে আলাদা কাজ নির্ধারণ।
- README/runbook-এ rollback/backup ধাপ স্পষ্ট করা (operator তথ্য পাওয়ার পরে)।

### Client-এর বাকি
- Vercel env নাম/Production scope secure UI-তে যাচাই; domain, HTTPS, headers, cookies ও proxy behavior পরীক্ষা।
- DB backup/restore drill, index inventory/maintenance, least privilege ও retention নিশ্চিত করা।
- শক্ত admin password, TEST data/mailbox, setup/reset-admin 404 smoke এবং MPGS flag বন্ধ নিশ্চিত করা।
- বাস্তব TEST service-এ browser, DB, Cloudinary, email ও MPGS sandbox যাচাই; error monitoring/incident owner নির্ধারণ।
- Scope, currency/tax, payment, company facts এবং customer data retention অনুমোদন।

### আইনজীবীর বাকি
- Terms, Privacy, Refund, data retention/deletion, processors/cross-border disclosure ও complaints wording পর্যালোচনা/অনুমোদন।

## হালনাগাদ যাচাই (B18–B20, B19a ও MPGS)

- **ছবি/bundle:** `PROGRESS.md`-এর B18a অনুযায়ী Cloudinary optimization ও bundle দেখা হয়েছে; B18b-তে chart lazy load হয়েছে। আগের সারির “bundle মাপা হয়নি” বক্তব্যটি এই batch-গুলোর পর আর ঠিক নয়। code touchpoint: `src/Components/ServiceDetail.jsx`, `src/app/[locale]/page.js`।
- **Cache:** B18b-তে public catalogue-এ 60-second cache যোগ হয়েছে। Vercel-এ cache hit/expiry যাচাই বাকি; code touchpoint `src/app/api/products/route.js`।
- **MPGS refund:** Refund flow implement হয়নি। `PROGRESS.md` B26b–B26d-তে checkout/webhook/return আছে, refund নেই; client-এর refund নিয়ম ও MPGS account না পাওয়া পর্যন্ত এটি বাকি।
- **B19a:** Integration test স্থগিত। `PROGRESS.md` B19a/B21a বলছে mock/unit test আছে, কিন্তু আসল DB-তে যাচাই বাকি।
- **MPGS flag বন্ধ রেখে launch:** `MPGS_CHECKOUT_ENABLED` বন্ধ থাকলে online card option আসবে না; service-এ চালু থাকলে শুধু bank transfer থাকবে। এটি client-এর সম্মত payment পদ্ধতি হতে হবে—সম্মতি না থাকলে launch-এর আগে client সিদ্ধান্ত দেবেন। প্রমাণ: `src/app/lib/paymentState.js`, `src/Components/ApplicationWizard.jsx`, `PROGRESS.md` B26b।
- **আমার করণীয় (সংশোধিত):** B20 code cleanup বাকি; `MANUAL_TEST.md`-এর browser checks চালিয়ে ফল লেখা বাকি; GitHub Actions-এর সর্বশেষ run ফল দেখা/নথিভুক্ত করা বাকি। Workflow-এর সংজ্ঞা `PROGRESS.md` B21a ও `.github/workflows/`-এ, কিন্তু workflow যোগ হওয়া সফল run-এর প্রমাণ নয়।

## Git log-এ দেখা handoff

সাম্প্রতিক commit-এ B21 CI, B22–23 scope/copy, B26b–d payment groundwork, এবং `dd10a9b` B29 docs আছে। Commit history code delivery দেখায়, production service সফলতার প্রমাণ নয়।
