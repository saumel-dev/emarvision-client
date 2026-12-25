# Launch checklist

এই নথি `AUDIT.md`-এর Phase 1–4, roadmap ও delivery checklist-এর বর্তমান অবস্থা মিলিয়ে লেখা। `PLAYBOOK.md` নেই। “শেষ” মানে নথি/code কাজ শেষ—live service অনুমোদন বা পরীক্ষা শেষ, এমন নয়।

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
| Admin image upload hardening | শেষ | `PROGRESS.md` B3 | আমি |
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
| Strong admin password ও অনুমোদিত admin account | বাকি | `PROGRESS.md` known leftovers; live account এখানে যাচাই হয়নি | client |
| TEST-only browser/flow walkthrough | বাকি | `MANUAL_TEST.md`; সব check pending | client |
| Setup/reset-admin production-এ বন্ধ নিশ্চিত করা | code অনুযায়ী শেষ; deployed route smoke বাকি | `src/app/api/admin/setup/route.js`, `src/app/api/admin/reset-admin/route.js`—production-এ 404 | client |
| MPGS বন্ধ রাখা, sandbox/live readiness আলাদা যাচাই | code অনুযায়ী default-off; live gateway test বাকি | `src/app/lib/paymentState.js`, `PROGRESS.md` B26b–B26d(c) | client |

## ২. Launch দিনের ধাপ

1. **Vercel Environment Variables:** শুধু variable-এর নাম মিলিয়ে নিন—`MONGODB_URI`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_BASE_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, SMTP নামগুলো, `ADMIN_NOTIFY_EMAIL`, `EMAIL_INQUIRY_AUTOREPLY`, `EMAIL_NOTIFY_CUSTOMER_STAGE`, এবং দরকারি `MPGS_*` নাম। Secret মান checklist/chat-এ লিখবেন না। Vercel-এ Production scope-এ সঠিক মান আছে কি না owner নিজে secure UI-তে যাচাই করবেন।
2. **HTTPS ও headers:** canonical domain HTTPS-এ খোলে, HTTP→HTTPS redirect, certificate, HSTS এবং security headers response-এ যাচাই করুন। CSP এখন Report-Only—report দেখে third-party/script দরকার নিশ্চিত না করে enforce করবেন না।
3. **DB backup/restore:** launch-এর ঠিক আগে provider snapshot/backup নিন; retention ও access সীমা নিশ্চিত করুন। আলাদা TEST/staging DB-তে restore করে application/auth data ও indexes যাচাই না করে production backup-কে সফল restore ধরে নেবেন না।
4. **Indexes:** DBA production collection-এর existing indexes দেখবেন। সমতুল্য থাকলে duplicate index বানাবেন না; না থাকলে অনুমোদিত maintenance window-তে `AUDIT.md`/`PROGRESS.md`-এর নাম ও options অনুযায়ী তৈরি করে verify করবেন। বিশেষ করে Application idempotency unique+sparse index ও B17a inquiry/audit indexes। App connection-এ Mongoose autoIndex/autoCreate default চালু হতে পারে—deploy-এর সময় খেয়াল রাখুন।
5. **Admin password:** শক্তিশালী, অনন্য password দিয়ে অনুমোদিত admin account প্রস্তুত করুন; password এখানে বা log-এ রাখবেন না। Login ও unauthenticated guard TEST পরিবেশে যাচাই করুন।
6. **TEST data:** শুধু synthetic `TEST` নাম/বার্তা, test-domain email, নকল ফোন এবং নিজস্ব TEST file/mailbox ব্যবহার করুন। Production customer data-তে পরীক্ষা নয়।
7. **Setup/reset-admin:** production deployment-এ `/api/admin/setup` ও `/api/admin/reset-admin` 404/অপ্রাপ্য—deployed HTTP check করুন; এগুলো দিয়ে production account তৈরি/মুছবেন না।
8. **MPGS:** launch-এ `MPGS_CHECKOUT_ENABLED` বন্ধ রাখুন। Flag ভুলে চালু হলেও test environment/version, সম্পূর্ণ config এবং অনুমোদিত test gateway ছাড়া code card payment দেখায় না; তবুও Vercel flag off নিশ্চিত করুন। Live merchant অনুমোদন ও sandbox→live যাচাই না হওয়া পর্যন্ত online card চালু নয়।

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
