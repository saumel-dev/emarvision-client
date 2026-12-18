# Launch audit — Phase 1: Project inventory

**তারিখ:** 2026-12-14  
**পরিধি:** এই Phase-এ শুধু repository source, config, scripts, models এবং tests পড়া হয়েছে। কোনো code/config/dependency পরিবর্তন করা হয়নি। `.env`/`.env.local`-এর কোনো value পড়া বা লেখা হয়নি; শুধু variable name-এর উপস্থিতি দেখা হয়েছে। Live MongoDB, Cloudinary, SMTP, deployed site বা browser walkthrough এই Phase-এ যাচাই করা হয়নি।

## 1. সংক্ষিপ্ত সিদ্ধান্ত

| বিষয় | অবস্থা | প্রমাণ/ব্যাখ্যা | ঝুঁকি | আকার | Client-এর সিদ্ধান্ত? |
|---|---|---|---|---|---|
| Framework ও মূল runtime | ✅ সম্পূর্ণ | Next.js `^16.5.0`, React `19.3.0`, App Router, `next-intl`, MongoDB/Mongoose, Better Auth এবং Nodemailer dependency-তে আছে — [package.json](./package.json:8) | Low | S | না |
| Public service catalogue ও detail | 🟡 আংশিক | Localized home, service detail API/page এবং service cards আছে — [home page](./src/app/%5Blocale%5D/page.js:14), [service API](./src/app/api/services/%5BproductId%5D/route.js:9) | Medium | S | না |
| Anonymous service application | 🟡 আংশিক | Wizard, server-side quote, document upload, bank transfer/deferred method, tracking code আছে; live DB/Cloudinary flow চালিয়ে দেখা হয়নি — [application API](./src/app/api/applications/route.js:38) | High | M | Payment/business rules-এর জন্য হ্যাঁ |
| Contact/inquiry flow | 🟡 আংশিক | Contact form `/api/inquiries`-এ save করে এবং async email auto-reply চালানোর চেষ্টা করে — [inquiry API](./src/app/api/inquiries/route.js:12) | Medium | S | Email recipient/provider-এর জন্য হ্যাঁ |
| Product purchase/order | ❌ নেই | Product catalogue CRUD/API আছে, কিন্তু checkout, order model, order API বা customer purchase page নেই — [API tree](./src/app/api/), [models](./src/app/lib/models/) | **Critical** যদি product sale launch scope হয় | L | **হ্যাঁ** |
| Customer account | ❌ নেই | Public registration/login/profile/order-history UI বা customer-owned session flow নেই; auth UI শুধু admin login — [admin login](./src/app/admin/login/page.js:8), [auth config](./src/app/lib/auth.js:30) | High যদি account দরকার হয় | M | **হ্যাঁ** |
| Admin management | 🟡 আংশিক | Admin dashboard, products, services, applications, inquiries, clients/projects, policies, settings আছে; live login/persistence walkthrough করা হয়নি — [admin sidebar](./src/Components/admin/Sidebar.jsx:54) | High | M | না, access/environment দিতে হবে |
| Tests | ❌ সম্পূর্ণ pass নয় | `npm test`: ২টি individual pricing test pass, `applicationEmail.test.js` module alias error-এ fail; মোট test summary: 3 tests reported, 2 pass, 1 fail | Medium | S | না |
| Launch/legal content | 🟡 আংশিক | Policy seed-এ client input placeholder আছে এবং code নিজেই privacy disclosure অসম্পূর্ণ বলেছে — [policies.js](./src/app/lib/policies.js:6), [policy checklist](./POLICY-PREPUBLICATION.md:1) | High | M | **হ্যাঁ** |

**সবচেয়ে গুরুত্বপূর্ণ scope finding:** বর্তমান source মূলত “service application + inquiry + admin CRM” সিস্টেম। এটি এখনো পূর্ণ e-commerce product-order system নয়। Product বিক্রি launch-এর business requirement হলে Phase 2-তে এটিকে প্রথম দিকের gap হিসেবে যাচাই করতে হবে।

## 2. প্রযুক্তি, version ও deploy সংক্রান্ত inventory

### Stack

- **Framework:** Next.js `^16.5.0`, App Router; React/React DOM `19.3.0` — [package.json](./package.json:8)। Next config-এ `next-intl` plugin, React Compiler, Turbopack CSS rule, Cloudinary remote image pattern এবং build CPU `1` সেট করা — [next.config.mjs](./next.config.mjs:1)।
- **Language:** JavaScript/JSX; TypeScript config বা `.ts/.tsx` source পাওয়া যায়নি — [jsconfig.json](./jsconfig.json:1)।
- **UI:** Tailwind CSS v4, HeroUI, Lucide, Motion, Recharts — [package.json](./package.json:17)।
- **Database:** MongoDB; application data Mongoose দিয়ে `emarvision` database-এ যায় — [db.js](./src/app/lib/db.js:8)। Better Auth native MongoDB client/adapter দিয়ে একই database ব্যবহার করে — [auth.js](./src/app/lib/auth.js:6)।
- **Authentication:** Better Auth email/password, Mongo adapter ও admin plugin — [auth.js](./src/app/lib/auth.js:30)। `disableSignUp: true` আছে; protected admin page/API-তে `session.user.role === "admin"` যাচাই হয় — [requireAdmin.js](./src/app/lib/requireAdmin.js:5)।
- **Image/file storage:** Public assets `public/assets`-এ; admin product image upload ও customer private document upload Cloudinary-তে যায়। Next image remote pattern কেবল `res.cloudinary.com`-এর জন্য আছে — [next.config.mjs](./next.config.mjs:7), [customer upload](./src/app/api/application-uploads/route.js:54)।
- **Email:** Nodemailer SMTP config; application/inquiry email code-এ আছে — [applicationEmail.js](./src/app/lib/applicationEmail.js:59)।
- **Deploy indication:** README Vercel deployment-এর কথা বলে — [README.md](./README.md:24); repository root-এ `.vercel` directory আছে। কিন্তু production deployment সফল, domain/SSL, CI/CD বা backup live-ভাবে যাচাই করা হয়নি।

### npm scripts

`dev`, `build`, `start`, `lint`, `test`, `create-admin`, `migrate:product-types`, `migrate:service-configs` আছে — [package.json](./package.json:4)। এছাড়া script file হিসেবে `promote-admin.mjs`, `activate-visible-service-configs.mjs` এবং migration files আছে — [scripts/](./scripts/).

**Observation:** README এখনো create-next-app-এর generic README; project-specific production runbook, deployment checklist বা rollback/backup instruction এতে নেই — [README.md](./README.md:1)। **অবস্থা:** 🟡 আংশিক · **ঝুঁকি:** Medium · **আকার:** S · **Client decision:** না।

## 3. Folder structure

```text
src/app/[locale]/       public localized pages
src/app/admin/          admin login + protected admin pages
src/app/api/            public/admin/auth API routes
src/app/lib/            DB, auth, pricing, email, validation, models
src/Components/         public and admin React components
src/data/               fallback catalog, product types, policy seed
src/i18n/               next-intl routing/request/navigation
messages/               en, ar, bn, hi, id translations
public/assets/          logo, service/payment/footer and other static assets
public/uploads/         existing product upload files
scripts/                admin and data migration utilities
test/                   Node test files
```

প্রমাণ: [src/](./src/), [messages/](./messages/), [public/](./public/), [scripts/](./scripts/), [test/](./test/).

বর্তমান Git worktree clean নয়: `main` branch `origin/main` থেকে 22 commit ahead এবং একাধিক tracked/untracked change আগে থেকেই আছে। তাই এই audit-এর scope-এ সেই পরিবর্তনগুলোকে audit-এর তৈরি পরিবর্তন ধরা হয়নি।

## 4. সব page/route

### Public pages

| Route | Source | কী করে |
|---|---|---|
| `/{locale}` | [page.js](./src/app/%5Blocale%5D/page.js:14) | Home/landing sections: hero, stats, consultation, solutions, how-it-works, categories, trust, FAQ |
| `/{locale}/services/{productId}` | [page.js](./src/app/%5Blocale%5D/services/%5BproductId%5D/page.js:3) | Service detail component লোড করে |
| `/{locale}/apply/{productId}` | [page.js](./src/app/%5Blocale%5D/apply/%5BproductId%5D/page.js:7) | Active service ও form/document enabled হলে application wizard দেখায়; নইলে not-found |
| `/{locale}/track` | [page.js](./src/app/%5Blocale%5D/track/page.js:3) | Tracking code + phone/email দিয়ে application tracking |

Supported locales `en`, `ar`, `bn`, `hi`, `id`; default `en`; Arabic `rtl` — [routing.js](./src/i18n/routing.js:3), [locale layout](./src/app/%5Blocale%5D/layout.js:56)।

### Admin pages

`/admin/login`, `/admin`, `/admin/products`, `/admin/products/new`, `/admin/products/{id}/edit`, `/admin/services`, `/admin/services/{productId}`, `/admin/applications`, `/admin/applications/{id}`, `/admin/inquiries`, `/admin/inquiries/{id}`, `/admin/clients`, `/admin/clients/new`, `/admin/clients/{id}`, `/admin/clients/{id}/edit`, `/admin/policies`, `/admin/settings` — [admin page tree](./src/app/admin/).

Admin protected layout session ও `admin` role যাচাই করে; ব্যর্থ হলে `/admin/login`-এ redirect করে — [protected layout](./src/app/admin/%28protected%29/layout.js:10)। Services/application screen-এ আলাদা loading/error boundary আছে — [admin services](./src/app/admin/%28protected%29/services/).

**Not found/500 inventory:** application route-এর নিজস্ব localized `not-found.js` আছে — [not-found.js](./src/app/%5Blocale%5D/apply/%5BproductId%5D/not-found.js:11)। Repository-তে আলাদা root `not-found.js` বা custom global `500` page পাওয়া যায়নি; admin-এর কিছু loading/error boundary আছে। এটি Phase 2 UX verification-এ আলাদা করে পরীক্ষা করতে হবে। **অবস্থা:** 🟡 আংশিক · **ঝুঁকি:** Medium · **আকার:** S · **Client decision:** না।

## 5. সব API route

### Authentication

- `GET/POST /api/auth/[...all]` — Better Auth handler; email sign-in POST-এ IP-based login rate limit — [route.js](./src/app/api/auth/%5B...all%5D/route.js:9)।

### Public API

- `GET /api/products` — visible product/service catalogue; type/category/search filter; service pricing/config summary — [route.js](./src/app/api/products/route.js:9)।
- `GET /api/services/{productId}` — localized public service data, description/gallery/FAQ, documents, pricing, form fields, enabled bank/deferred methods — [route.js](./src/app/api/services/%5BproductId%5D/route.js:9)।
- `GET /api/categories` — product/service category list — [route.js](./src/app/api/categories/route.js:8)।
- `GET /api/company` — public contact/social/company identifiers-এর selected fields — [route.js](./src/app/api/company/route.js:4)।
- `GET /api/policies` — seeded/admin-edited policy content — [route.js](./src/app/api/policies/route.js:4)।
- `POST /api/inquiries` — contact inquiry save, service reference validate, async auto-reply — [route.js](./src/app/api/inquiries/route.js:12)।
- `POST /api/applications/quote` — server-side service quote/payment-method response — [route.js](./src/app/api/applications/quote/route.js:7)।
- `POST /api/application-uploads` — anonymous PDF/JPG/PNG upload to authenticated Cloudinary — [route.js](./src/app/api/application-uploads/route.js:26)।
- `POST /api/applications` — application create, server-side answer/price/document/payment validation, tracking code — [route.js](./src/app/api/applications/route.js:38)।
- `POST /api/track` — tracking code + submitted phone/email যাচাই করে customer-visible timeline — [route.js](./src/app/api/track/route.js:9)।

### Admin API

`/api/admin/applications`, `/api/admin/applications/{id}`, `/document`, `/email`; `/categories`; `/clients`, `/clients/{id}`, `/clients/{id}/projects`; `/company`; `/inquiries`, `/inquiries/{id}`, `/inquiries/{id}/email`, `/inquiries/export`; `/policies`; `/products`, `/products/{id}`, `/products/bulk-images`; `/projects/{id}`; `/service-configs/{productId}`; `/upload`; `/seed` — [admin API tree](./src/app/api/admin/).

`/api/admin/setup` এবং `/api/admin/reset-admin` development-only setup/reset endpoint; source-এ production-এ 404, secret ও rate limit check আছে — [setup](./src/app/api/admin/setup/route.js:8), [reset](./src/app/api/admin/reset-admin/route.js:8)।

Admin routes-এ সাধারণভাবে `requireAdmin()` call করা আছে — উদাহরণ [application admin API](./src/app/api/admin/applications/%5Bid%5D/route.js:10), [product admin API](./src/app/api/admin/products/route.js:6)।

## 6. Database model/collection inventory

Mongoose model ও field schema source-এ নিম্নরূপ। Live database-এ collection আছে কিনা বা data completeness এই Phase-এ যাচাই করা হয়নি।

| Collection/model | Fields ও ব্যবহার | প্রমাণ |
|---|---|---|
| `products` / `Product` | `productId` unique, `itemType` (`product/service`), `category`, `price`, `oldPrice`, `visible`, `coverImage`, `discountType`, `discountValue`, localized `title*` ও `description*` | [Product.js](./src/app/lib/models/Product.js:3) |
| `serviceconfigs` / `ServiceConfig` | `productId`; `description` (enabled, localized short/long, gallery, FAQs, status); `documents` (requirements, types, size); `pricing` (mode/base/old/currency/VAT/fee/packages); `applicationForm` (typed localized fields/options); `payment` (methods, full/deposit, bank details); `tracking` (enabled/stages/customer visibility) | [ServiceConfig.js](./src/app/lib/models/ServiceConfig.js:43) |
| `applications` / `Application` | service/product + package + price snapshot; localized answers; document metadata; applicant name/phone/email/locale; email status; unique tracking code; current stage/history; payment method/status/amount/bank slip/verification/legacy MPGS fields | [Application.js](./src/app/lib/models/Application.js:7) |
| `applicationuploads` / `ApplicationUpload` | anonymous owner hash, service/kind/requirement, Cloudinary public ID/resource/format/version/bytes, consumed marker, expiry TTL | [ApplicationUpload.js](./src/app/lib/models/ApplicationUpload.js:3) |
| `inquiries` / `Inquiry` | name, company, email, phone, interest, message, service reference, locale, auto-reply status/reason/time, status (`new/in_progress/closed`) | [Inquiry.js](./src/app/lib/models/Inquiry.js:3) |
| `categories` / `Category` | name, slug, itemType; `(itemType, slug)` unique index | [Category.js](./src/app/lib/models/Category.js:3) |
| `clients` / `Client` | name, company, email, phone, region, status (`active/inactive/vip`), notes | [Client.js](./src/app/lib/models/Client.js:3) |
| `projects` / `Project` | client reference, title, serviceType, status (`pending/ongoing/delivered/cancelled`), start/due date, value, description | [Project.js](./src/app/lib/models/Project.js:3) |
| `company` / `Company` | default key, legal name, CR/VAT/national address, support/complaints/privacy email, phone/WhatsApp/social URLs | [Company.js](./src/app/lib/models/Company.js:3) |
| `policies` / `Policy` | unique slug, title, version, effectiveDate, lastUpdated, sections with title/clauses | [Policy.js](./src/app/lib/models/Policy.js:3) |
| `ratelimitbuckets` / `RateLimitBucket` | unique key, count, resetAt TTL, timestamps | [RateLimitBucket.js](./src/app/lib/models/RateLimitBucket.js:3) |
| Better Auth collections | Auth adapter native MongoDB collections; source explicitly uses `user` in admin script and `session` reset behavior is documented in project notes | [auth.js](./src/app/lib/auth.js:30), [create-admin.mjs](./scripts/create-admin.mjs:15) |

Application indexes include product/stage/payment/date, createdAt, applicant email/phone; tracking code unique/indexed — [Application.js](./src/app/lib/models/Application.js:16)।

**Order collection:** `Order` model বা order collection source-এ নেই। Product order data এবং inventory/stock model-ও নেই। **অবস্থা:** ❌ নেই · **ঝুঁকি:** Critical যদি product purchase launch-এর অংশ হয় · **আকার:** L · **Client decision:** হ্যাঁ।

## 7. Environment variables (শুধু নাম ও কাজ)

`.env.example`-এ 19টি variable name documented — [.env.example](./.env.example:1)। `.env.local` file উপস্থিত, কিন্তু এর কোনো value audit-এ পড়া/লিখা হয়নি। Source reference দেখে কাজগুলো হলো:

| Variable | কাজ | Source evidence |
|---|---|---|
| `MONGODB_URI` | Mongoose ও Better Auth MongoDB connection | [db.js](./src/app/lib/db.js:11) |
| `BETTER_AUTH_SECRET` | Better Auth signing/secret configuration | [auth.js](./src/app/lib/auth.js:34) |
| `NEXT_PUBLIC_BASE_URL` | Auth base URL, email links/website URL | [auth.js](./src/app/lib/auth.js:21), [applicationEmail.js](./src/app/lib/applicationEmail.js:83) |
| `ADMIN_SETUP_SECRET` | Development admin setup/reset secret | [setup route](./src/app/api/admin/setup/route.js:12) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Admin image ও private application file upload/signing | [upload route](./src/app/api/application-uploads/route.js:11) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | SMTP server connection/auth | [applicationEmail.js](./src/app/lib/applicationEmail.js:59) |
| `EMAIL_FROM`, `EMAIL_REPLY_TO` | Sender ও reply-to address | [applicationEmail.js](./src/app/lib/applicationEmail.js:84) |
| `ADMIN_NOTIFY_EMAIL` | New application admin notification recipient | [applicationEmail.js](./src/app/lib/applicationEmail.js:86) |
| `EMAIL_NOTIFY_CUSTOMER_STAGE` | Customer stage-note email চালু/বন্ধ | [admin application route](./src/app/api/admin/applications/%5Bid%5D/route.js:53) |
| `EMAIL_INQUIRY_AUTOREPLY` | Inquiry auto-reply disable flag | [applicationEmail.js](./src/app/lib/applicationEmail.js:126) |
| `INQUIRY_RESPONSE_TIME` | Inquiry email-এর expected response text | [applicationEmail.js](./src/app/lib/applicationEmail.js:134) |
| `NODE_ENV` | Production-only setup blocking এবং upload cookie `secure` behavior | [setup route](./src/app/api/admin/setup/route.js:9), [upload route](./src/app/api/application-uploads/route.js:70) |

**অজানা/যাচাই করা যায়নি:** কোন environment-এ কোন variable actually set, SMTP/Cloudinary credential valid কিনা, production values configured কিনা—values ইচ্ছাকৃতভাবে দেখা হয়নি। **অবস্থা:** 🟡 আংশিক · **ঝুঁকি:** High · **আকার:** S · **Client decision:** provider/domain বাছাইয়ের জন্য হ্যাঁ।

## 8. User types ও permission

| User type | Source-এ দেখা capability | অবস্থা |
|---|---|---|
| Visitor | Localized home/service catalogue/detail দেখা, company contact/policies দেখা | ✅ Code path আছে — [locale layout](./src/app/%5Blocale%5D/layout.js:60) |
| Anonymous customer/applicant | Inquiry পাঠানো; service form পূরণ; PDF/JPG/PNG document ও bank slip upload; bank transfer/deferred method বাছাই; tracking code + phone/email দিয়ে status দেখা | 🟡 Code path আছে, live integration test হয়নি — [wizard](./src/Components/ApplicationWizard.jsx:39), [tracker](./src/Components/TrackerForm.jsx:18) |
| Admin | Dashboard; product/category/image CRUD; service configuration; application search/filter/detail/stage/payment/document/email; inquiry list/status/delete/export/email; client/project CRM; policies/company/password settings | 🟡 Code path আছে, live session/persistence test হয়নি — [sidebar](./src/Components/admin/Sidebar.jsx:54) |
| Customer account user | Public signup/login/profile/order history | ❌ Source-এ নেই; auth UI admin login-কেন্দ্রিক — [login](./src/app/admin/login/page.js:8) |
| Other roles | `admin` ছাড়া role-specific capability | ❌ যাচাই করা যায়নি/দেখা যায়নি; server check explicit admin role — [requireAdmin.js](./src/app/lib/requireAdmin.js:11) |

## 9. মূল business flow — source অনুযায়ী

### Service দেখা → inquiry/application → tracking

1. Locale middleware পাঁচ locale চালায় — [proxy.js](./src/proxy.js:7)।
2. Public service data `/api/products?itemType=service` ও detail `/api/services/{productId}` থেকে আসে; service config active না হলে detail 404 — [products API](./src/app/api/products/route.js:31), [service API](./src/app/api/services/%5BproductId%5D/route.js:12)।
3. Detail page-এ application form/documents available হলে Apply link আসে; নইলে details inquiry করার পথ আছে — [ServiceDetail.jsx](./src/Components/ServiceDetail.jsx:37)।
4. Wizard quote-এর জন্য server-এ package/service config পাঠায়; final amount server-side `calculateApplicationPrice()` থেকে হয় — [quote route](./src/app/api/applications/quote/route.js:15), [pricing](./src/app/lib/applicationPricing.js:6)।
5. Uploads আগে Cloudinary-তে authenticated resource হিসেবে যায়; পরে application submit-এ owner/service/requirement/expiry যাচাই হয় — [upload route](./src/app/api/application-uploads/route.js:43), [application route](./src/app/api/applications/route.js:61)।
6. Submit-এ application snapshot, payment state, initial stage/history এবং tracking code তৈরি হয়; তারপর email task schedule হয় — [application route](./src/app/api/applications/route.js:85)।
7. Admin stage/payment update করে; customer tracking endpoint কেবল customer-visible stages/notes ফেরত দেয় — [admin application route](./src/app/api/admin/applications/%5Bid%5D/route.js:21), [track route](./src/app/api/track/route.js:17)।

**Flow status:** 🟡 আংশিক — code path বিস্তৃত, কিন্তু live database, upload, SMTP এবং browser end-to-end চালানো হয়নি। **ঝুঁকি:** High · **আকার:** M · **Client decision:** payment/stage/notification policy-এর জন্য হ্যাঁ।

### Contact inquiry

Contact form name/email validation সহ inquiry save করে; optional service reference server-side product থেকে resolve করে; তারপর auto-reply-এর জন্য `after()` task চালায় — [inquiries route](./src/app/api/inquiries/route.js:17)। Admin list-এ search/status/pagination/export এবং detail-এ status/delete/resend flow আছে — [admin inquiry page](./src/app/admin/%28protected%29/inquiries/page.js:15), [inquiry API](./src/app/api/admin/inquiries/%5Bid%5D/route.js:17)।

**Flow status:** 🟡 আংশিক — SMTP availability ও delivery test করা হয়নি। **ঝুঁকি:** Medium · **আকার:** S · **Client decision:** support mailbox/response time-এর জন্য হ্যাঁ।

### Product catalogue বনাম product sale

Product model-এ price/discount/visibility/cover image আছে এবং admin catalogue CRUD আছে — [Product.js](./src/app/lib/models/Product.js:5), [admin product API](./src/app/api/admin/products/route.js:15)। কিন্তু public product detail/checkout/cart/order/payment confirmation/invoice/refund flow-এর route/model/source পাওয়া যায়নি।

**Flow status:** ❌ Product purchase নেই · **ঝুঁকি:** Critical যদি “প্রোডাক্ট বিক্রি” launch requirement হয় · **আকার:** L · **Client decision:** product sale সত্যিই launch scope কিনা, payment gateway ও fulfilment কী হবে তা আগে ঠিক করতে হবে।

### User account

Better Auth endpoint ও admin sign-in আছে; public customer account page/registration/password reset/email verification/profile/order history source-এ নেই। Auth config email/password চালু রাখলেও public sign-up disable করেছে — [auth.js](./src/app/lib/auth.js:30)।

**Flow status:** ❌ Customer account নেই · **ঝুঁকি:** High যদি repeat customer/account দরকার হয় · **আকার:** M · **Client decision:** হ্যাঁ।

## 10. Tests ও coverage

দুটি test file আছে — [test/](./test/):

- `servicePricing.test.js`: lowest package price, VAT/fee arithmetic, contact/disabled pricing fallback — [servicePricing.test.js](./test/servicePricing.test.js:5)।
- `applicationEmail.test.js`: পাঁচ locale, Arabic RTL, HTML escaping/header injection, tracking-disabled email, empty company config, missing SMTP config, inquiry email escaping/locale, inquiry recipient/IP rate-limit logic — [applicationEmail.test.js](./test/applicationEmail.test.js:8)।

### এই Phase-এ চালানো test ফল

```text
npm test
2 passed
1 failed
Failure: test/applicationEmail.test.js cannot resolve package '@/app'
         imported by src/app/lib/company.js
```

Node ESM-এর `type: module` warning-ও এসেছে। `servicePricing.test.js` pass করেছে; `applicationEmail.test.js` test body পর্যন্ত না গিয়ে import resolution-এ fail করেছে। এটি code behavior-এর pass নয়। **অবস্থা:** ❌ সম্পূর্ণ pass নয় · **ঝুঁকি:** Medium · **আকার:** S · **Client decision:** না।

**যা test-এ নেই:** browser E2E, public locale/RTL navigation, admin login/session, MongoDB persistence, service config CRUD, Cloudinary upload/download, application submit against DB, payment verification, tracking API integration, email delivery, product purchase/order—source-এ test file পাওয়া যায়নি। **অবস্থা:** 🟡 আংশিক · **ঝুঁকি:** High · **আকার:** M · **Client decision:** test environment/data access-এর জন্য হ্যাঁ।

## 11. Phase 1-এ কোড থেকে নিশ্চিত না হওয়া client প্রশ্ন

সর্বোচ্চ ১০টি প্রশ্ন; এগুলোর উত্তর source থেকে নির্ভরযোগ্যভাবে জানা যায় না:

1. Launch-এ কি **শুধু service application/inquiry**, নাকি downloadable/physical **product sale**-ও অবশ্যই থাকবে?
2. কোন দেশ/দেশগুলোতে বিক্রি হবে এবং billing currency কি শুধু SAR?
3. Payment-এর জন্য launch-এ কোন মাধ্যম চাই: bank transfer, pay-later, card gateway, Apple Pay, Mada, Tabby—কোনগুলো?
4. Service application-এর status/stage, expected SLA, cancellation/refund এবং deposit rule business-wise কী?
5. কোন mailbox থেকে customer/admin email যাবে এবং কোন SMTP/email provider অনুমোদিত?
6. Customer-এর account দরকার, নাকি tracking code + phone/email-ই যথেষ্ট?
7. Service documents কতদিন রাখতে হবে, কে দেখতে পারবে, এবং deletion/request workflow কী হবে?
8. Company-এর final legal name, CR/VAT/national address, support/complaints/privacy contact কী?
9. Privacy/Terms/Refund policy কে legal review ও approve করবেন, এবং Saudi PDPL অনুযায়ী কোন retention/complaint wording চাই?
10. Production domain/SSL/Vercel account, MongoDB/Cloudinary ownership, backup policy এবং launch-এর আগে live test data/credentials কে দেবে?

## Phase 1 status

Phase 1 inventory সম্পন্ন। পরবর্তী কাজ শুরু করা হবে কেবল user-এর **“পরের ফেজ করো”** নির্দেশের পর।

---

# Phase 2: ফিচার ও পণ্যের গ্যাপ

**পরিধি:** এই ফেজে product/order, payment, booking, account, notification, admin, legal content, UX, responsive/accessibility, SEO, analytics ও localization code path পড়ে যাচাই করা হয়েছে। Phase 1-এর প্রশ্নের উত্তর এখনো পাওয়া যায়নি; তাই payment channel, দেশ, currency, booking model, client email owner ইত্যাদিকে **যাচাই করা যায়নি** হিসেবে রাখা হয়েছে। কোনো code/config/dependency পরিবর্তন করা হয়নি; `.env` value পড়া হয়নি।

## Gap summary

| Observation | অবস্থা | প্রমাণ/নিরীক্ষা | ঝুঁকি | আকার | Client-এর সিদ্ধান্ত? |
|---|---|---|---|---|---|
| Product checkout/order/payment | ❌ নেই | Product catalogue/detail data আছে; `Order` model, cart/checkout, purchase endpoint, stock, invoice/receipt, refund flow বা payment webhook নেই. Payment graphics-ও marketing trust section-এ, payment integration নয় — [Trust.jsx](./src/Components/Trust.jsx:78), [API routes](./src/app/api/), [models](./src/app/lib/models/) | Critical, যদি product sale launch-এ লাগে | L | হ্যাঁ—product sale, payment ও fulfilment |
| Service online payment | ❌ নেই | UI-তে MPGS toggle/config fields আছে, কিন্তু public API শুধু `bankTransfer/deferred` ফেরায় এবং submit-এ `onlineCard: false`; প্রকৃত gateway/webhook নেই — [service API](./src/app/api/services/%5BproductId%5D/route.js:35), [submit API](./src/app/api/applications/route.js:54), [editor](./src/app/admin/%28protected%29/services/%5BproductId%5D/ServiceConfigEditor.jsx:105) | High | L | হ্যাঁ—দেশ/গেটওয়ে/মাধ্যম |
| Service payment records | 🟡 আংশিক | Server amount হিসাব করে; bank transfer/deferred pending, admin paid/rejected করতে পারে. Invoice/receipt, automatic payment confirmation, refund workflow, gateway failure/deduplication/webhook নেই — [applicationPricing.js](./src/app/lib/applicationPricing.js:6), [admin application API](./src/app/api/admin/applications/%5Bid%5D/route.js:42) | High | M | হ্যাঁ—manual vs gateway, receipt/refund |
| Booking/schedule/availability | ❌ নেই | Service application fields-এ date type থাকতে পারে, কিন্তু booking slot calendar, capacity/availability lock বা cancellation endpoint নেই — [ServiceConfig.js](./src/app/lib/models/ServiceConfig.js:33), [applications API](./src/app/api/applications/route.js:18) | High যদি appointment booking বিক্রির অংশ হয় | L | হ্যাঁ—service booking model |
| Duplicate application/order | 🟡 আংশিক | Upload record একবার claim হয় এবং unique tracking code আছে; কিন্তু application idempotency key/client duplicate submit protection দেখা যায়নি — [application API](./src/app/api/applications/route.js:61), [Application.js](./src/app/lib/models/Application.js:13) | Medium | M | হ্যাঁ—duplicate policy |
| Customer account | ❌ নেই | Auth sign-up বন্ধ; public customer login/profile/reset/verification/order history route/page নেই — [auth config](./src/app/lib/auth.js:30), [page tree](./src/app/) | Medium/High, account requirement-এর উপর নির্ভরশীল | M | হ্যাঁ |
| Email notifications | 🟡 আংশিক | Application/inquiry email, admin notification এবং customer stage-note email code আছে; SMTP delivery/status live যাচাই হয়নি. `EMAIL_NOTIFY_CUSTOMER_STAGE`-এর default/production setting অজানা — [applicationEmail.js](./src/app/lib/applicationEmail.js:59), [stage API](./src/app/api/admin/applications/%5Bid%5D/route.js:53) | High | M | হ্যাঁ—provider, sender, recipient, notification policy |
| Admin coverage | 🟡 আংশিক | Products/services/applications/inquiries/clients/projects/policies/company settings আছে; user management/role management, product orders, inventory, reporting export for applications নেই; inquiry-তে pagination আছে, application list API-তেও pagination/filter আছে — [Sidebar.jsx](./src/Components/admin/Sidebar.jsx:54), [ApplicationsList.jsx](./src/Components/admin/ApplicationsList.jsx:7) | High যদি order/user admin দরকার হয় | M/L | হ্যাঁ—role ও sales workflow |
| Legal/public content | 🟡 আংশিক | Terms, privacy, refund, rights dialog আছে; policy seed-এ `[CLIENT_INPUT]` items বাদ পড়ে, source privacy disclosure অসম্পূর্ণ বলে; prepublication checklist-এ legal identity/PDPL/refund approval বাকি — [PolicyDialogs.jsx](./src/Components/PolicyDialogs.jsx:5), [policies.js](./src/app/lib/policies.js:6), [policy seed](./src/data/policy-seed.json:463), [checklist](./POLICY-PREPUBLICATION.md:1) | High | M | **হ্যাঁ—legal owner/client approval** |
| FAQ/contact | 🟡 আংশিক | Home FAQ এবং service FAQ editor/rendering আছে; FAQ page/route নয়. Contact form আছে, কিন্তু privacy/terms anchors `#` placeholder — [Faq.jsx](./src/Components/Faq.jsx:1), [ServiceDetail.jsx](./src/Components/ServiceDetail.jsx:34), [ContactForm.jsx](./src/Components/ContactForm.jsx:366) | Medium | S | হ্যাঁ—final content |
| Loading/error/empty/validation UX | 🟡 আংশিক | Application wizard ও tracker-এ loading/error; admin services-এ loading/error boundary, admin lists-এ empty state. Public generic route-wide error/not-found, all admin CRUD failure/success feedback একইভাবে আছে কিনা নিশ্চিত নয়; visual/browser check করা হয়নি — [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:39), [TrackerForm.jsx](./src/Components/TrackerForm.jsx:18), [services error.js](./src/app/admin/%28protected%29/services/error.js:1) | Medium | M | না |
| 404/500 | 🟡 আংশিক | Apply route-specific not-found এবং service admin error boundary আছে; root-level not-found/global error page source-এ পাওয়া যায়নি — [apply not-found](./src/app/%5Blocale%5D/apply/%5BproductId%5D/not-found.js:11), [page tree](./src/app/) | Low/Medium | S | না |
| Responsive design | 🟡 আংশিক | Components-এ `sm/md/lg` responsive utilities ও mobile nav patterns আছে; device/browser test হয়নি — [Navbar.jsx](./src/Components/Navbar.jsx:102), [Services.jsx](./src/Components/Services.jsx:33) | Medium | M | না |
| Accessibility | 🟡 আংশিক | কিছু meaningful image alt, label, `aria-label`, `role=alert/status`, focus-visible আছে; পুরো site keyboard/screen-reader/contrast audit করা হয়নি — [admin login](./src/app/admin/login/page.js:68), [TrackerForm.jsx](./src/Components/TrackerForm.jsx:19) | Medium | M | না |
| SEO | ❌/যাচাই হয়নি | Public `generateMetadata`/metadata, Open Graph, canonical, sitemap, robots, structured data source search-এ পাওয়া যায়নি; image alt কিছু ক্ষেত্রে আছে, dynamic service images/সব asset-এর alt যাচাই হয়নি — [locale layout](./src/app/%5Blocale%5D/layout.js:60), [page tree](./src/app/) | Medium | S/M | Client-এর brand/SEO content লাগবে |
| Analytics/tracking | ❌ নেই | Analytics SDK, event/page tracking reference পাওয়া যায়নি; service application tracking code ব্যবসায়িক status tracking, analytics নয় — [package.json](./package.json:17), [src/](./src/) | Low/Medium | S | হ্যাঁ—analytics ও consent |
| Locale/currency | 🟡 আংশিক | পাঁচ locale; SAR default/config currency; static payment presentation assets-এ একাধিক channel-এর logo থাকলেও integration প্রমাণ নয়. সব user-facing copy translation completeness যাচাই হয়নি — [routing.js](./src/i18n/routing.js:3), [ServiceConfig.js](./src/app/lib/models/ServiceConfig.js:48), [Trust.jsx](./src/Components/Trust.jsx:12) | Medium | M | **হ্যাঁ—target locale/country/currency** |

## বিস্তারিত যাচাই

### 1) Payment, order, booking

- **Payment gateway:** কোনো gateway client/server integration, payment intent/session creation, callback/webhook route বা signature verification নেই. Schema-তে legacy MPGS IDs রাখা আছে, কিন্তু application submit স্পষ্টভাবে online card বন্ধ রাখে — [Application.js](./src/app/lib/models/Application.js:14), [applications route](./src/app/api/applications/route.js:54)। **অবস্থা:** ❌ নেই · **ঝুঁকি:** High · **আকার:** L · **সিদ্ধান্ত:** হ্যাঁ।
- **যা কাজ করে:** service-এর জন্য server-side price/VAT/fee/deposit; bank details প্রকাশ; transfer slip optional upload; payment pending অবস্থায় application save; admin paid/rejected mark করতে পারে — [applicationPricing.js](./src/app/lib/applicationPricing.js:6), [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:94), [admin application API](./src/app/api/admin/applications/%5Bid%5D/route.js:42)।
- **যা নেই:** customer-facing invoice/receipt generation/download; refund action/state transition API; automatic failed/duplicate gateway payment recovery; payment notification semantics; order entity. `refunded/failed` enum value থাকলেই refund workflow implemented হয় না — [Application.js](./src/app/lib/models/Application.js:14)।
- **Booking:** schedule/slot/capacity model নেই। Applicant-defined date field form configuration-এ যোগ করা যেতে পারে, কিন্তু তা booked slot lock করে না — [ServiceConfig.js](./src/app/lib/models/ServiceConfig.js:33)।
- **Cancellation:** service application/customer cancellation API বা admin cancel action দেখা যায়নি; stage config arbitrary হতে পারে, কিন্তু cancellation-specific invariant নেই — [admin application route](./src/app/api/admin/applications/%5Bid%5D/route.js:21)।

### 2) User, email ও admin

- **Customer registration/login/password reset/email verification/profile/order history:** public flow নেই; Better Auth sign-up disabled — [auth.js](./src/app/lib/auth.js:30)। Admin-এর password change UI আছে, কিন্তু customer self-service নয় — [settings page](./src/app/admin/%28protected%29/settings/page.js:17)।
- **Application email:** applicant email থাকলে confirmation; configured admin recipient-এ application notification; application email failed হলে admin থেকে resend — [applicationEmail.js](./src/app/lib/applicationEmail.js:71), [email API](./src/app/api/admin/applications/%5Bid%5D/email/route.js:11)।
- **Inquiry email:** auto-reply toggle, recipient/IP rate limit, admin manual resend code আছে — [applicationEmail.js](./src/app/lib/applicationEmail.js:124), [inquiry email API](./src/app/api/admin/inquiries/%5Bid%5D/email/route.js:12)।
- **Stage email:** customer note ও env flag থাকলে async email; provider delivery test হয়নি — [application route](./src/app/api/admin/applications/%5Bid%5D/route.js:53)।
- **Admin:** Product/service/config, client/project, policy/company, inquiry/application controls আছে. Admin user list/role editor নেই; admin role create/promote করার scripts আছে — [create-admin.mjs](./scripts/create-admin.mjs:1), [promote-admin.mjs](./scripts/promote-admin.mjs:1)।
- **Search/filter/pagination:** applications API search + service/stage/payment filters + pagination; inquiries search/status/pagination/export; clients/products search আছে, pagination প্রমাণ নেই — [applications list API](./src/app/api/admin/applications/route.js:10), [inquiries page](./src/app/admin/%28protected%29/inquiries/page.js:15), [products page](./src/app/admin/%28protected%29/products/page.js:28), [clients page](./src/app/admin/%28protected%29/clients/page.js:15)।
- **Dashboard/reporting:** inquiry/product/client/project/application counts, paid amount grouping, trends/chart আছে; downloadable application/sales report দেখা যায়নি — [dashboard](./src/app/admin/%28protected%29/page.js:46)।

### 3) Content, UX ও technical presentation

- **Legal:** Four policy types (`terms`, `privacy`, `refund`, `rights`) UI-তে list হয় — [PolicyDialogs.jsx](./src/Components/PolicyDialogs.jsx:5)। Client input placeholder থাকা clause public policy থেকে filter হয়; এই কারণে legal তথ্য পূরণ না করলে policy incomplete হতে পারে — [policies.js](./src/app/lib/policies.js:14), [policy seed](./src/data/policy-seed.json:491)।
- **Cookie notice:** cookie banner/consent UI source search-এ পাওয়া যায়নি। Functional cookie-র বাইরে analytics/marketing cookie আছে কিনা client/platform config থেকে যাচাই করা যায়নি। **অবস্থা:** 🟡 যাচাই করা যায়নি · **ঝুঁকি:** Medium · **আকার:** S · **সিদ্ধান্ত:** হ্যাঁ—analytics/ad cookies ব্যবহার হবে কিনা।
- **Form UX:** inquiry/application/tracker forms-এ client/server validation এবং কিছু success/error status আছে. সব form field validation message, focus/error summary এবং network failure state browser-এ যাচাই হয়নি — [ContactForm.jsx](./src/Components/ContactForm.jsx:249), [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:70)।
- **404/500:** apply-specific not-found আছে; root/global 404 বা user-facing global error boundary নেই বলে source tree-তে দেখা গেছে — [apply not-found](./src/app/%5Blocale%5D/apply/%5BproductId%5D/not-found.js:11)।
- **Responsive/accessibility:** responsive Tailwind classes বহু component-এ আছে. Manual viewport, keyboard-only, screen-reader, contrast ratio verification করা হয়নি—তাই “সম্পূর্ণ” বলা যায় না।
- **SEO:** metadata/OG/sitemap/robots/canonical/JSON-LD-এর implementation পাওয়া যায়নি; search engine production behavior যাচাই হয়নি।
- **Analytics:** page/event conversion analytics code পাওয়া যায়নি; external deploy injection/config যাচাই করা হয়নি।
- **Localization:** locale routing ও `messages/{en,ar,bn,hi,id}.json`; RTL শুধুমাত্র Arabic config. কিছু application/tracker/not-found copy component-এ inline locale object হিসেবে রয়েছে, তাই অনুবাদ এক জায়গায় কেন্দ্রীভূত নয় — [routing.js](./src/i18n/routing.js:3), [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:1)। Translation quality/completeness native speaker দিয়ে যাচাই হয়নি।
- **Currency:** service pricing-এ configurable currency field আছে, default `SAR`; multi-currency conversion, tax treatment বা locale-specific currency business rule যাচাই করা যায়নি — [ServiceConfig.js](./src/app/lib/models/ServiceConfig.js:48)।

## Client-এর উত্তর/সিদ্ধান্তের অবস্থা

Phase 1-এর ১০টি client question-এর উত্তর এই পর্যায়ে পাওয়া যায়নি। তাই নিচের items **যাচাই করা যায়নি**: product sale launch scope, target country, accepted payment methods, cancellation/refund rule, operational booking slots, email provider/recipient, customer account necessity, document retention, legal policy approval, analytics consent/domain/backup ownership। Code-এ payment logos বা policy wording থাকাকে business approval/working integration হিসেবে ধরা হয়নি।

## Phase 2 status

Phase 2 সম্পন্ন। Phase 3 (Security audit) শুরু করতে user-এর **“পরের ফেজ করো”** নির্দেশের অপেক্ষা।

---

# Phase 3: নিরাপত্তা অডিট

**পরিধি/সীমা:** এই ফেজে source/config/dependency audit হয়েছে। কোনো penetration test, live deployment test, database permission review, secret scanner বা git object/commit diff দিয়ে secret content audit করা হয়নি। `.env` এবং `.env.local`-এর মান কখনো পড়া/দেখানো হয়নি। `.env.local` আছে এবং `.gitignore`-এ `.env*` ignore হয়; git path history query-তে `.env.example` ছাড়া ignored local env path পাওয়া যায়নি। এটি সম্পূর্ণ secret-history guarantee নয়।

## নিরাপত্তা ফলের সারাংশ

| ক্ষেত্র | অবস্থা | ফল/প্রমাণ | ঝুঁকি | আকার | Client সিদ্ধান্ত? |
|---|---|---|---|---|---|
| Auth/session ও admin role | 🟡 আংশিক | Better Auth email/password, signup disabled, admin plugin; protected layout ও admin API-তে explicit `role === admin` check আছে — [auth.js](./src/app/lib/auth.js:30), [requireAdmin.js](./src/app/lib/requireAdmin.js:5) | Medium | M | না |
| Password/session cookie internals | 🟡 যাচাই করা যায়নি | Password hashing/session cookie attributes Better Auth dependency-managed; এই audit-এ library runtime config/cookie output পরীক্ষা হয়নি | Medium | M | না |
| Login brute-force | 🟡 আংশিক | Sign-in endpoint IP-ভিত্তিক 8/min limiter; DB-backed fixed-window limiter আছে. Distributed/proxy correctness ও lockout/credential-stuffing resistance যাচাই হয়নি — [auth route](./src/app/api/auth/%5B...all%5D/route.js:9), [rateLimit.js](./src/app/lib/rateLimit.js:4) | Medium | S | Hosting/proxy config জানতে হবে |
| Admin authorization | 🟡 আংশিক | Admin API-র অধিকাংশই `requireAdmin`; admin pages protected layout-এ role check. সব endpoint-এর runtime integration test করা হয়নি — [requireAdmin.js](./src/app/lib/requireAdmin.js:5) | High | M | না |
| Public IDOR | 🟡 আংশিক | Customer track requires random tracking code + matching phone/email and returns limited fields; upload ownership/service/expiry/one-time claim checks আছে — [track route](./src/app/api/track/route.js:15), [application route](./src/app/api/applications/route.js:61) | Medium | M | Document retention/access policy-তে হ্যাঁ |
| Input/schema validation | 🟡 আংশিক | Service config, applications, inquiries validate; several admin CRUD endpoints trust/cast raw fields and malformed JSON/IDs can become server errors — [validation](./src/app/lib/serviceConfigValidation.js:1), [product PUT](./src/app/api/admin/products/%5Bid%5D/route.js:26) | High | M | না |
| Server-owned prices | ✅ সম্পূর্ণ (service application) | Quote ও submit দুই জায়গায় DB config থেকে price/deposit recompute; client amount গ্রহণ করে না — [applicationPricing.js](./src/app/lib/applicationPricing.js:6), [application API](./src/app/api/applications/route.js:52) | Low | S | না |
| Upload security | 🟡 আংশিক | Customer upload 5MB, PDF/JPG/PNG magic bytes, service requirement, authenticated Cloudinary; admin image upload শুধু MIME check, size/magic validation নেই — [customer upload](./src/app/api/application-uploads/route.js:10), [admin upload](./src/app/api/admin/upload/route.js:20) | High | M | না |
| XSS/CSRF/SSRF | 🟡 আংশিক | `dangerouslySetInnerHTML`/user HTML sink search-এ পাওয়া যায়নি; inquiry HTML escape করা; CSRF library/session behavior, CSP, external URL policies পূর্ণভাবে যাচাই হয়নি — [email tests](./test/applicationEmail.test.js:26), [auth.js](./src/app/lib/auth.js:30) | Medium | M | না |
| Security headers/CORS/HTTPS | ❌ config-এ নেই/যাচাই হয়নি | Next config-এ headers/CSP/HSTS/CORS policy নেই; deployed proxy/domain headers যাচাই করা যায়নি — [next.config.mjs](./next.config.mjs:1) | High | S/M | Hosting owner-এর সাথে হ্যাঁ |
| Secret hygiene | 🟡 আংশিক | `.env.local` উপস্থিত, `.env*` ignore; source-এ secret refs server-side, কোনো `NEXT_PUBLIC_*` secret দেখা যায়নি. Git history-এর blob content scan করা হয়নি — [.gitignore](./.gitignore:24), [auth.js](./src/app/lib/auth.js:34) | High | M | Secret owner/rotation-এ হ্যাঁ |
| Error/log privacy | 🟡 আংশিক | বেশিরভাগ customer error generic; quote handler `error.message` ফেরায়; server logs কিছু ID/reason লেখে. PII লগে যায় কিনা সব flow/runtime-এ যাচাই হয়নি — [quote route](./src/app/api/applications/quote/route.js:20), [email lib](./src/app/lib/applicationEmail.js:64) | Medium | S | Retention policy-তে হ্যাঁ |
| Payment webhook | ❌ নেই | Payment gateway webhook/signature/replay protection নেই; online card flow বন্ধ — [application API](./src/app/api/applications/route.js:54) | High | L | হ্যাঁ—gateway নির্বাচন |
| Dependency audit | ❌ clean নয় | `npm audit`: 8 vulnerabilities — 1 critical, 7 moderate; advisories `cross-spawn` critical, `minimatch` moderate dependency chain — lockfile-based report | High | S/M | না |
| Database/backup/monitoring | 🟡 যাচাই করা যায়নি | Schema/index কিছু আছে; live DB user privilege, backup/restore drill, monitoring/error tracking code/config প্রমাণিত নয় — [models](./src/app/lib/models/), [db.js](./src/app/lib/db.js:8) | High | M | **হ্যাঁ—DB/hosting operator** |

## বিস্তারিত finding

### A. Authentication, session, authorization ও IDOR

1. **Admin role server-side enforce করা হয়:** `requireAdmin()` session না থাকলে 401, role admin না হলে 403 দেয় — [requireAdmin.js](./src/app/lib/requireAdmin.js:5)। Protected admin layout-ও redirect-এর আগে session ও role যাচাই করে — [layout.js](./src/app/admin/%28protected%29/layout.js:10)। Admin API route-গুলোর search/read-এ অধিকাংশ handler-এ `requireAdmin()` দেখা গেছে; তবে route-by-route automated authorization test নেই। **অবস্থা:** 🟡 আংশিক · **ঝুঁকি:** Medium · **আকার:** M · **সিদ্ধান্ত:** না।
2. **Sign-up বন্ধ ও login limit আছে:** Better Auth email/password enabled, `disableSignUp: true`; sign-in route-এ 8 request/minute/IP — [auth.js](./src/app/lib/auth.js:32), [route.js](./src/app/api/auth/%5B...all%5D/route.js:9)। Limiter MongoDB collection/TTL-ভিত্তিক — [rateLimit.js](./src/app/lib/rateLimit.js:4)। Proxy trust/real client IP platform-এ সঠিকভাবে নির্ধারিত কিনা যাচাই করা যায়নি; `requestAddress()` সরাসরি `x-forwarded-for`-এর প্রথম অংশ নেয় — [rateLimit.js](./src/app/lib/rateLimit.js:33)।
3. **Password hash ও auth cookie flags:** Better Auth-managed behavior; source code থেকে hash algorithm, `httpOnly/secure/sameSite` actual session-cookie values এখানে যাচাই করা হয়নি। Customer upload owner cookie-তে `httpOnly`, `sameSite=lax`, production secure আছে — [upload route](./src/app/api/application-uploads/route.js:70)। **অবস্থা:** 🟡 যাচাই করা যায়নি · **ঝুঁকি:** Medium · **আকার:** M · **সিদ্ধান্ত:** না।
4. **IDOR:** Application admin detail/document endpoints প্রথমে admin role check করে, object ID দিয়ে application খুঁজে; document URL-ও ওই application record-এর document list থেকেই তৈরি — [document route](./src/app/api/admin/applications/%5Bid%5D/document/route.js:8)। Public tracking-এর code format random 48-bit hex component ও applicant phone/email matching লাগে; response সীমিত stage timeline — [track route](./src/app/api/track/route.js:13)। Upload owner hash, service ID, unconsumed state, expiry, requirement এবং one-time claim যাচাই আছে — [applications route](./src/app/api/applications/route.js:61)। এগুলো source-level evidence; adversarial integration test হয়নি।

### B. Input validation, injection ও mass assignment

1. **Service application price tampering:** Client price/total/due amount পাঠালেও server তা ব্যবহার করে না; stored service config ও package ID থেকে amount পুনর্গণনা — [applications route](./src/app/api/applications/route.js:52), [applicationPricing.js](./src/app/lib/applicationPricing.js:6)। Service field answers allowed field/options দিয়ে validate হয় — [applications route](./src/app/api/applications/route.js:18)। **অবস্থা:** ✅ source-এ server-calculated।
2. **Admin product update validation দুর্বল:** `itemType` allowlist, কিন্তু string fields-এর type/length/content allowlist নেই; numeric cast সীমিত; `visible`-এ `Boolean(body.visible)` string `"false"`-কেও true করতে পারে; update-এ `runValidators` নেই — [product route](./src/app/api/admin/products/%5Bid%5D/route.js:28)। Admin-only হওয়ায় privilege boundary সীমিত, কিন্তু accidental/data integrity risk আছে। **ঝুঁকি:** Medium · **আকার:** S · **client সিদ্ধান্ত:** না।
3. **Other admin CRUD:** Client/project/inquiry/policy routes explicit field allowlist ব্যবহার করে, যা mass assignment কমায়; তবে কিছু route malformed ID/body/type/field length/date/number robustly reject করে না এবং model update validators ধারাবাহিক নয় — [client route](./src/app/api/admin/clients/%5Bid%5D/route.js:25), [project route](./src/app/api/admin/projects/%5Bid%5D/route.js:10), [inquiry route](./src/app/api/admin/inquiries/%5Bid%5D/route.js:21)। Role field এসব updates-এ allowlist-এ নেই।
4. **NoSQL injection:** Search APIs query string-কে regex-এ ব্যবহারের আগে metacharacter escape করে — [public products](./src/app/api/products/route.js:19), [admin products](./src/app/admin/%28protected%29/products/page.js:24)। কিছু client search-এ raw regex string ব্যবহৃত; এটি Mongo operator injection নয়, কিন্তু regex complexity/large query performance risk থাকে — [clients page](./src/app/admin/%28protected%29/clients/page.js:21)। `request.json()` object থেকে raw Mongo filter সরাসরি spread করার প্রমাণ এই sampled routes-এ পাওয়া যায়নি।
5. **Quote error leakage:** Public quote endpoint catch-এ exception-এর `message` client-কে 400 response-এ ফেরত দেয় — [quote route](./src/app/api/applications/quote/route.js:20)। Error message-এ internal config/implementation detail আসার সম্ভাবনা আছে; production-safe generic response ও server-side logging প্রয়োজন। **অবস্থা:** ❌ safe generic handling নয় · **ঝুঁকি:** Medium · **আকার:** S · **সিদ্ধান্ত:** না।

### C. Upload, XSS, CSRF, SSRF, headers

1. **Customer private upload:** 5MB limit, PDF/JPEG/PNG magic-byte verification, MIME match, active service/document requirement, Cloudinary `authenticated` type, random public ID, private metadata/short-lived upload record — [upload route](./src/app/api/application-uploads/route.js:10)। Admin-only signed URL route authorization দেয় — [document route](./src/app/api/admin/applications/%5Bid%5D/document/route.js:8)। Signed URL-এর lifetime/access expiry behavior app code-এ স্পষ্টভাবে সীমিত নয়; Cloudinary account behavior যাচাই করা যায়নি।
2. **Admin image upload:** MIME allowlist-এ SVG সহ image type, কিন্তু file size cap, signature/magic-byte check, actual decoded image validation, dimensions limit বা SVG sanitization নেই; upload response failure-এ provider error text ফেরত আসতে পারে — [admin upload](./src/app/api/admin/upload/route.js:20)। SVG active content risk বিবেচনায় আলাদা sanitize/deny policy দরকার। Admin auth আবশ্যক, তাই risk authenticated operator/upload path-এ সীমিত। **ঝুঁকি:** High · **আকার:** M · **সিদ্ধান্ত:** না।
3. **XSS:** `dangerouslySetInnerHTML`/`innerHTML` usage search-এ source match পাওয়া যায়নি. React text rendering default escaping; email builder-এ untrusted HTML-escaping test আছে — [applicationEmail tests](./test/applicationEmail.test.js:26)। Full dependency/client browser XSS test হয়নি.
4. **CSRF:** SameSite cookie config upload-owner cookie-তে `lax`; Better Auth trusted origins configured. State-changing custom admin routes-এ explicit CSRF token/origin check source search-এ দেখা যায়নি। Better Auth protection ও browser-origin enforcement runtime-এ test হয়নি — [auth.js](./src/app/lib/auth.js:35)। **ঝুঁকি:** Medium · **আকার:** M · **সিদ্ধান্ত:** না।
5. **SSRF/open redirect:** Server-side arbitrary URL fetch flow search-এ দেখা যায়নি; upload outbound URL fixed Cloudinary host. Admin bulk image URL exact `https` + `res.cloudinary.com` allowlist — [bulk-images](./src/app/api/admin/products/bulk-images/route.js:18)। Auth callback/open redirect behavior library-managed, runtime test হয়নি.
6. **Headers/CORS:** `next.config.mjs`-এ `headers()` configuration নেই; CSP, HSTS, frame/referrer/permissions policy বা CORS policy app code-এ পাওয়া যায়নি — [next.config.mjs](./next.config.mjs:1)। Hosting layer headers/HTTPS আছে কিনা **যাচাই করা যায়নি**।

### D. Secrets, logs, data, dependency ও operations

- **Env files:** `.env.local` file উপস্থিত বলে Phase 1-এ শুধু filename/metadata দেখা হয়েছে; values ইচ্ছাকৃতভাবে access করা হয়নি। `.gitignore` `.env*` exclude করে — [.gitignore](./.gitignore:24)। `git log --all --name-only` path query-তে `.env.example`-এর নাম দেখা গেছে, `.env.local` নয়; tracked path list-এও `.env.example` আছে, local file নেই। Git blobs/history-তে secret content scan করা হয়নি—তাই “কোনো secret কখনো commit হয়নি” নিশ্চিত বলা যায় না।
- **Client bundle exposure:** `NEXT_PUBLIC_` variable কেবল `NEXT_PUBLIC_BASE_URL`; auth secret, DB URI, SMTP ও Cloudinary secret server-side references-এ — [auth.js](./src/app/lib/auth.js:22), [applicationEmail.js](./src/app/lib/applicationEmail.js:59)। `.env.local` মান/build artifact inspect করা হয়নি।
- **Error/log:** Quote exception message leak finding উপরে আছে। Admin config errors generic; logs-এ application ID/service config error থাকে — [service config route](./src/app/api/admin/service-configs/%5BproductId%5D/route.js:36)। Application email log redacted reason/application identifier ব্যবহার করে বলে code comments/functions-এ আছে — [applicationEmail.js](./src/app/lib/applicationEmail.js:64)। Full log sink/access/retention live environment থেকে যাচাই করা যায়নি।
- **Personal data:** Applicant name, phone, email, form answers, document names/Cloudinary identifiers, payment slip metadata DB-তে সংরক্ষিত; admin detail-এ PII ও document links দেখানো হয় — [Application.js](./src/app/lib/models/Application.js:10), [ApplicationDetails.jsx](./src/Components/admin/ApplicationDetails.jsx:18)। Public tracking query-তে contact comparison এবং timeline response আছে. Retention/deletion/anonymization process source-এ নেই; client privacy policy-তেও retention disclosure placeholder ছিল — [policy seed](./src/data/policy-seed.json:491)। **ঝুঁকি:** High · **আকার:** M · **সিদ্ধান্ত:** হ্যাঁ।
- **Database:** Mongoose schema ও কয়েকটি unique/query/TTL index আছে — [Application.js](./src/app/lib/models/Application.js:16), [ApplicationUpload.js](./src/app/lib/models/ApplicationUpload.js:15)। Mongo user least-privilege, IP/network allowlist, encryption-at-rest, backup schedule/restore drill এবং production schema/index build status **যাচাই করা যায়নি**।
- **Monitoring:** Error tracking/alerting SDK/config code dependency/source search-এ পাওয়া যায়নি. Availability/alert/incident runbook **যাচাই করা যায়নি**.
- **`npm audit`:** চালানো ফল: **8 vulnerabilities (7 moderate, 1 critical)**। Critical `cross-spawn` Windows command injection advisories; moderate `minimatch` globparts amplification/literal escaping advisories, transitive chain `@typescript-eslint/*`/`typescript-eslint`-এর মাধ্যমে এসেছে। `npm audit fix` চালানো হয়নি; package/lockfile পরিবর্তন করা হয়নি। **ঝুঁকি:** High · **আকার:** M (dependency graph যাচাই/upgrade/regression test) · **সিদ্ধান্ত:** না।

## Security launch blockers / recommended follow-up

1. **High — Dependency advisory:** `npm audit`-এর critical/moderate graph-এর parent path যাচাই করে compatible patched versions পরিকল্পনা করুন; এই audit-এ update করা হয়নি।
2. **High — Admin upload hardening:** size, content signature/decode, dimensions ও SVG sanitization/deny policy নির্ধারণ করুন — [admin upload route](./src/app/api/admin/upload/route.js:20)।
3. **Medium — Quote error response:** public API-তে raw exception message বাদ দিয়ে generic error দিন, বিস্তারিত server log-এ রাখুন — [quote route](./src/app/api/applications/quote/route.js:20)।
4. **High — Headers/hosting:** production response-এ CSP/HSTS/frame/referrer/permissions headers, HTTPS redirect ও CORS scope deploy-এর সামনে যাচাই করুন — [next.config.mjs](./next.config.mjs:1)।
5. **High — PII lifecycle:** document/applicant-data retention, deletion request, DB backup/encryption/least privilege/restore test এবং privacy disclosure client/legal owner দিয়ে নিশ্চিত করুন — [Application.js](./src/app/lib/models/Application.js:10), [privacy seed](./src/data/policy-seed.json:491)।
6. **Medium — Admin validation consistency:** product/client/project/inquiry handlers-এ request schema, type/range/length, valid ObjectId, update validators ও consistent JSON error handling পর্যালোচনা করুন — [product route](./src/app/api/admin/products/%5Bid%5D/route.js:21), [project route](./src/app/api/admin/projects/%5Bid%5D/route.js:6)।

## Phase 3 status

Phase 3 code/dependency security review সম্পন্ন। Runtime/service-provider verification ছাড়া কিছু operational controls **যাচাই করা যায়নি** হিসেবে রইল। Phase 4 শুরু হবে user-এর **“পরের ফেজ করো”** নির্দেশের পর।

---

# Phase 4: Code quality, performance, deployment ও launch roadmap

**পরিধি:** source/config statically review করা হয়েছে। Build, lint, tests, browser/Lighthouse, bundle analyzer, live database বা production deploy চালানো হয়নি। কারণ user-এর কঠিন সীমা অনুযায়ী `AUDIT.md` ছাড়া অন্য কোনো file পরিবর্তন করা যাবে না; build/test tool-এর generated/cache output অন্য file-এ লিখতে পারে। Existing Phase 1 test result (`npm test` 2 pass / 1 fail) [ऊপরের test section](#10-tests-ও-coverage)-এ আছে; সেটি এই phase-এ পুনরায় চালানো হয়নি।

## Code quality

| Observation | অবস্থা | প্রমাণ/ব্যাখ্যা | ঝুঁকি | আকার | Client-এর সিদ্ধান্ত? |
|---|---|---|---|---|---|
| অতিবড়/ঘন file | 🟡 আংশিক | source line count-এ `Categories.jsx` 387, `ProductForm.jsx` 381, `ContactForm.jsx` 355; service editor ~32KB, wizard ~24KB; বড় component-এ একাধিক flow একত্র — [Categories.jsx](./src/Components/Categories.jsx:1), [ServiceConfigEditor.jsx](./src/app/admin/%28protected%29/services/%5BproductId%5D/ServiceConfigEditor.jsx:1), [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:1) | Medium | M | না |
| Duplicate/business logic | 🟡 আংশিক | Email locale copy/escaping ও UI locale copy একাধিক component-এ; pricing logic application/catalog-এর জন্য আলাদা helper—যা business distinction হতে পারে; copy consistency test নেই — [applicationEmail.js](./src/app/lib/applicationEmail.js:1), [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:1), [servicePricing.js](./src/app/lib/servicePricing.js:1) | Low/Medium | M | না |
| Hardcoded values | 🟡 আংশিক | default production auth domain, default `SAR`, locale arrays, static locale strings ও product/category assumptions source-এ আছে — [auth.js](./src/app/lib/auth.js:21), [ServiceConfig.js](./src/app/lib/models/ServiceConfig.js:48), [routing.js](./src/i18n/routing.js:3) | Medium | S/M | domain/currency-এর জন্য হ্যাঁ |
| Naming/style consistency | 🟡 আংশিক | `.js/.jsx`, mixed formatting এবং component-এ compressed one-line JSX/form logic আছে; ESLint config আছে, কিন্তু lint result এই ফেজে নেওয়া হয়নি — [eslint.config.mjs](./eslint.config.mjs:1), [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:1) | Low | M | না |
| Error handling | 🟡 আংশিক | কিছু API generic error দেয়; কিছু JSON parsing/DB errors catch করে না; quote exception message expose করে (Security finding) — [client route](./src/app/api/admin/clients/%5Bid%5D/route.js:21), [quote route](./src/app/api/applications/quote/route.js:20) | Medium | M | না |

Line counts shell-এ `src`, `scripts`, `test`-এর `.js/.jsx/.mjs` source files মেপে দেখা হয়েছে; উপরের বড় ৩ file-এর line counts সুনির্দিষ্ট। কোনো file edit করা হয়নি।

## Tests ও verification coverage

- **বর্তমান test suite:** দুইটি test file মাত্র। Pricing helper এবং email rendering/rate-limit helper-এর unit coverage আছে — [test/](./test/)।
- **Recorded run:** `npm test`-এ 2 pass, 1 fail; `applicationEmail.test.js` import-time-এ Node `@/app` alias resolve করতে পারেনি। Node ESM module-type warning-ও হয়েছিল। বিস্তারিত [test ফল](#10-tests-ও-coverage)।
- **অনুপস্থিত automated coverage:** auth login/admin authorization, input validation matrix, application+Mongo persistence, uploads, payment state transitions, mail delivery, service admin CRUD, order flow, browser responsiveness/accessibility/SEO—test files-এ এসবের evidence নেই।
- **Launch quality gate:** build/lint/prod-like start/browser smoke এখনো audit-এ verify করা হয়নি; build/test পুনরায় চালালে শুধু audit file-এর বাইরে generated output তৈরি হওয়ার সম্ভাবনা আছে, তাই এই task constraint-এ করা হয়নি।

## Performance ও scalability

| Observation | অবস্থা | Evidence | ঝুঁকি | আকার | Client সিদ্ধান্ত? |
|---|---|---|---|---|---|
| Product/service listing unbounded | 🟡 আংশিক | Public products API visible matching records সব fetch করে, client categories UI-ও product/category list fetch করে; admin product list ও service list-এ explicit pagination নেই — [products API](./src/app/api/products/route.js:31), [products page](./src/app/admin/%28protected%29/products/page.js:33), [services page](./src/app/admin/%28protected%29/services/page.js:10) | Medium যখন data বড় হবে | M | না |
| Inquiry export unbounded | 🟡 আংশিক | Export endpoint সব inquiry একসাথে `find().sort().lean()` করে; large dataset-এ memory/response growth সম্ভাব্য — [export route](./src/app/api/admin/inquiries/export/route.js:5) | Medium | S/M | না |
| Application query | ✅/🟡 | List API filter + page limit + `Promise.all`; schema query indexes আছে. Stage config lookup সব config fetch করে; real data volume/plan explain জানা নেই — [applications API](./src/app/api/admin/applications/route.js:28), [Application.js](./src/app/lib/models/Application.js:16) | Medium | M | না |
| N+1 queries | 🟡 আংশিক | Dashboard parallel aggregate/count queries ও client page aggregate ব্যবহার করে; reviewed main pages-এ obvious per-row DB loop দেখা যায়নি. সব route profile করা হয়নি — [dashboard](./src/app/admin/%28protected%29/page.js:52), [clients page](./src/app/admin/%28protected%29/clients/page.js:30) | Low/Medium | M | না |
| Caching | 🟡 আংশিক | Public dynamic data APIs `force-dynamic`/`no-store`; component client-side fetch করে, cache disabled. Public catalogue traffic/cache strategy নির্ধারিত নয় — [products API](./src/app/api/products/route.js:7), [Categories.jsx](./src/Components/Categories.jsx:85) | Medium | M | Cache freshness/business tradeoff-এ হ্যাঁ |
| Images | 🟡 আংশিক | Static/regular images Next `<Image>` ব্যবহার করে; uploaded Cloudinary service gallery-তে `unoptimized` — [ServiceDetail.jsx](./src/Components/ServiceDetail.jsx:32), [next.config.mjs](./next.config.mjs:7) | Medium | M | না |
| Bundle/load | 🟡 যাচাই করা যায়নি | Bundle analyzer নেই/চালানো হয়নি; Home imports multiple interactive components/charts, কিন্তু bundle size measurement নেই — [home page](./src/app/%5Blocale%5D/page.js:1), [package.json](./package.json:4) | Medium | M | না |
| DB connection | 🟡 আংশিক | Mongoose connection cache করা হয়; query latency/connection pool metrics নেই — [db.js](./src/app/lib/db.js:3) | Medium | M | hosting scale জানতে হবে |

## Deploy readiness

| Item | অবস্থা | প্রমাণ/অজানা | ঝুঁকি | আকার | Client সিদ্ধান্ত? |
|---|---|---|---|---|---|
| Build passes | 🟡 যাচাই করা যায়নি | `npm run build` এই phase-এ চালানো হয়নি; prior project notes-এ পুরোনো build pass mention আছে, কিন্তু বর্তমান dirty tree-র build result নয় — [PROJECT_NOTES.md](./PROJECT_NOTES.md:1), [package.json](./package.json:4) | High | S | না |
| Lint passes | 🟡 যাচাই করা যায়নি | `npm run lint` configured, current tree-তে run result নেই — [package.json](./package.json:4), [eslint.config.mjs](./eslint.config.mjs:1) | Medium | S | না |
| Production env list | 🟡 আংশিক | `.env.example`-এ variable names documented; actual production values/config validity দেখা হয়নি (secret protection মেনে) — [.env.example](./.env.example:1) | High | S | provider/domain-এর জন্য হ্যাঁ |
| README/runbook | ❌ project-specific নয় | README default create-next-app template; project-specific deployment/rollback/backup guide নেই — [README.md](./README.md:1) | Medium | S | না |
| CI/CD | ❌ source evidence নেই | `.github` workflow বা অন্য CI pipeline file listing-এ পাওয়া যায়নি. Remote provider settings যাচাই করা যায়নি — [repo root](./) | High | M | হ্যাঁ—operator/platform |
| Domain/SSL | 🟡 যাচাই করা যায়নি | Code-এ production auth fallback domain আছে, কিন্তু ownership, DNS, TLS, redirect ও deployed response headers test হয়নি — [auth.js](./src/app/lib/auth.js:26) | High | M | হ্যাঁ |
| DB backup/restore | 🟡 যাচাই করা যায়নি | Backup schedule, retention, restore drill source/repo-তে নেই | Critical যদি customer/application data live হয় | M | **হ্যাঁ—DB owner** |
| App error monitoring | ❌ source evidence নেই | Error tracker/alerting SDK/config/test নেই — [package.json](./package.json:17) | High | M | হ্যাঁ—service owner/provider |
| Migration/run scripts | 🟡 আংশিক | Admin/data migration scripts আছে; কিছু script `.env.local` পড়ে DB-তে write করে—চালানো হয়নি; production execution/rollback SOP নেই — [scripts/](./scripts/) | High | M | **হ্যাঁ—production DB owner** |

## চূড়ান্ত অগ্রাধিকার roadmap

Severity order business scope অনুযায়ী; Product sale launch-এর বাধ্যতামূলক scope কি না এখনো client answer নেই। File paths নিচে প্রমাণ/সম্ভাব্য কাজের স্থান; **এই audit-এ সেগুলো পরিবর্তন করা হয়নি**।

### 1. 🔴 Launch-এর আগে অবশ্যই

| কাজ | ফাইল/অংশ | আকার | নির্ভরতা | Client সিদ্ধান্ত? |
|---|---|---|---|---|
| **সিদ্ধান্ত নিন launch-এ product sale আছে কি না।** থাকলে order/cart/checkout, payment, confirmation, invoice/refund ও fulfilment workflow implement এবং test না হওয়া পর্যন্ত product-sale launch blocker | নতুন order API/model/page; বর্তমান [Product.js](./src/app/lib/models/Product.js:1), [API tree](./src/app/api/) | L | Gateway, product type/delivery/stock rules | **হ্যাঁ—অবশ্যই** |
| Service online collection দরকার হলে gateway integration, signed webhook/idempotency, failure/replay handling, reconciliation/receipt/refund design | [Application.js](./src/app/lib/models/Application.js:14), [application API](./src/app/api/applications/route.js:54), নতুন payment routes | L | Target country, merchant account, payment method, currency | **হ্যাঁ—অবশ্যই** |
| Resolve `npm audit` Critical/Moderate graph; compatibility fix-এর পরে isolated verification | [package.json](./package.json:1), [package-lock.json](./package-lock.json:1) | M | Compatible patched dependency versions | না |
| Harden admin product image upload: body/file size, signature/content decode, dimension limits, SVG policy; provider failure errors sanitize | [admin upload route](./src/app/api/admin/upload/route.js:20) | M | Accepted image types/size | না |
| Configure/test production security headers, HTTPS/HSTS/CSP/CORS and trusted proxy/client-IP assumptions | [next.config.mjs](./next.config.mjs:1), hosting config (বর্তমানে repo-তে নেই) | M | Deployment platform/domain/third-party content | **হ্যাঁ—hosting owner** |
| Remove public raw exception details; consistent validation/errors in API; test negative inputs/auth for every admin handler | [quote route](./src/app/api/applications/quote/route.js:20), [admin API tree](./src/app/api/admin/) | M | না | না |
| Publish client/legal-approved Terms, Privacy, Refund and company legal/contact data; retention/processor/cross-border/data-right disclosures সম্পূর্ণ | [policy seed](./src/data/policy-seed.json:463), [prepublication checklist](./POLICY-PREPUBLICATION.md:1), [Company model](./src/app/lib/models/Company.js:1) | M | Legal owner + actual company/service facts | **হ্যাঁ—অবশ্যই** |
| DB backup, restore drill, least privilege, access/network policy এবং private document/data retention/deletion plan নিশ্চিত | [db.js](./src/app/lib/db.js:8), [Application.js](./src/app/lib/models/Application.js:7), DB provider settings | M | Database operator/retention requirement | **হ্যাঁ—অবশ্যই** |
| Current tree-তে build/lint চালিয়ে result review, E2E smoke (admin auth, inquiry, application, upload/tracking, email/payment state) এবং production-like browser check | [package.json](./package.json:4), [test/](./test/) | M | Safe isolated environment/DB credentials; audit file-only restriction তুলে verification authorization | Test environment-এ হ্যাঁ |

### 2. 🟠 Launch-এর প্রথম সপ্তাহে

| কাজ | ফাইল/অংশ | আকার | নির্ভরতা | Client সিদ্ধান্ত? |
|---|---|---|---|---|
| Product/service list ও inquiry export pagination/limits; query index ও growth monitoring | [products API](./src/app/api/products/route.js:31), [products page](./src/app/admin/%28protected%29/products/page.js:33), [export route](./src/app/api/admin/inquiries/export/route.js:5) | M | Expected catalogue/inquiry volume | না |
| Server/API schema validation standardize; ObjectId, field lengths, enum, date/number constraints, Mongoose validators | [admin API tree](./src/app/api/admin/) | M | না | না |
| Global localized 404/error UI এবং user-facing CRUD/network error/success states complete করা | [src/app/](./src/app/) | M | UX copy | না |
| SEO metadata, OG image, canonical, sitemap, robots ও service/product structured data যোগ/verify | [locale layout](./src/app/%5Blocale%5D/layout.js:1), public routes | M | Final public URLs/SEO content | **হ্যাঁ—brand/SEO owner** |
| Customer/admin mail provider, from/reply-to, admin recipient, stage mail flag ও delivery/retry monitoring production test | [applicationEmail.js](./src/app/lib/applicationEmail.js:59), [env example](./.env.example:11) | S/M | SMTP/provider account, mailbox owner | **হ্যাঁ** |
| Application list/admin accessibility & mobile checks; keyboard, focus, contrast, screen reader, RTL visual walkthrough | [ApplicationWizard.jsx](./src/Components/ApplicationWizard.jsx:90), [ApplicationsList.jsx](./src/Components/admin/ApplicationsList.jsx:1), [messages/](./messages/) | M | Browser/device matrix | না |
| Error monitoring/alerting ও incident response owner configure | dependency/hosting config | M | Provider/account, alert recipient | **হ্যাঁ** |

### 3. 🟡 পরে (প্রয়োজন/ব্যবসায়িক scope থাকলে)

| কাজ | ফাইল/অংশ | আকার | নির্ভরতা | Client সিদ্ধান্ত? |
|---|---|---|---|---|
| Customer account, password reset/email verification/profile/order history | নতুন customer auth/pages; current [auth.js](./src/app/lib/auth.js:30) admin-focused | L | Account requirement/privacy model | **হ্যাঁ** |
| Appointment slot, capacity, cancellation/reschedule, stock/availability workflow | ServiceConfig/Application ও ভবিষ্যৎ booking/order model | L | প্রতিটি service/product-এর operational rules | **হ্যাঁ** |
| Analytics/conversion events ও consent/cookie notice (যদি non-essential tracking থাকে) | Locale layout/public components | M | Analytics vendor, lawful basis/consent/legal review | **হ্যাঁ** |
| Bundle/Core Web Vitals profiling, image optimizer vs Cloudinary optimization, caching strategy | Home/client components, public APIs, [next.config.mjs](./next.config.mjs:1) | M | Real user traffic/measurement | cache freshness-এর জন্য হ্যাঁ |
| বড় component-কে testable components/hooks/services-এ ভাগ, locale copy centralize ও TypeScript migration বিবেচনা | [Categories.jsx](./src/Components/Categories.jsx:1), [ProductForm.jsx](./src/app/admin/%28protected%29/products/ProductForm.jsx:1), [ContactForm.jsx](./src/Components/ContactForm.jsx:1) | M/L | Team maintenance priority | না |

## ক্লায়েন্টকে জিজ্ঞেস করার প্রশ্ন

1. Launch scope কি service application/inquiry-তে সীমিত, নাকি product checkout-ও প্রথম দিন থেকে চাই?
2. কোন দেশ/দেশগুলোতে বিক্রি হবে; currency, tax/VAT ও Government Charges কীভাবে দেখাবেন?
3. কোন payment channels/gateway এবং merchant account ইতিমধ্যে আছে? Bank transfer/pay-later কি launch-এর জন্য যথেষ্ট?
4. Service-এর appointment/slot booking দরকার, নাকি form submission + manual processing যথেষ্ট? Cancellation/reschedule/deposit policy কী?
5. Email provider, sender mailbox, admin notification recipient এবং customer stage updates-এর owner কে?
6. Customer login/account, order history ও password reset দরকার কি?
7. Applicant document/PII কতদিন রাখা হবে; deletion request কে process করবে; database backup/restore owner কে?
8. Final registered legal entity/contact details ও Privacy/Terms/Refund copy কে approve করবেন?
9. Production domain, hosting, DNS/SSL, MongoDB, Cloudinary ও payment account কার মালিকানায়/কার access-এ?
10. Analytics/advertising tracking ব্যবহার হবে কি; হলে কোন vendor ও cookie consent requirement কী?

## Delivery-এর আগের checklist

- [ ] Launch scope (service-only বনাম product commerce), countries, currencies, payment methods client লিখিতভাবে approve করেছেন।
- [ ] Critical dependency advisories resolved; dependency update-এর পরে lint/build/test result green।
- [ ] Admin image upload limits/content checks; auth/session/admin authorization/CSRF/security headers production-like test-এ যাচাই।
- [ ] Production env variable **names and required configuration** deployment platform-এ set; secret values repository/chat/report-এ প্রকাশিত নয়; auth base URL/trusted origins production domain-এর সাথে মেলে।
- [ ] MongoDB least-privilege/network restrictions, automated backup, restore drill, retention/deletion policy owner নিশ্চিত করেছেন।
- [ ] Cloudinary private documents admin-only signed access-এ; expiry, retention, deletion/cleanup process test করা।
- [ ] Customer application submit, duplicate/retry, quote, bank transfer/deferred/manual verification, status/tracking, email failure/retry end-to-end verified।
- [ ] Product sale launch scope হলে order/checkout/payment/webhook/receipt/refund/fulfilment flow implement ও test সম্পন্ন; না হলে catalog-কে purchase-ready হিসেবে উপস্থাপন করা হবে না।
- [ ] Public Terms, Privacy, Refund/rights policy legal approvalসহ publish; placeholder বা অসম্পূর্ণ client-input clause নেই।
- [ ] ৫ locale content review; Arabic RTL, mobile layout, keyboard/screen reader/contrast এবং visible 404/error/empty/loading/form success/error checked।
- [ ] SEO title/description/OG/canonical/sitemap/robots/structured data; production domain-এ crawl check।
- [ ] Monitoring/alert recipient, incident contact, rollback/redeploy plan, domain SSL এবং CI/CD deployment verified।
- [ ] Admin account creation/reset/setup endpoint production-এ অপ্রাপ্য; শুধু অনুমোদিত admin user বিদ্যমান।

## Phase 4 ও audit status

চার phase-এর code review সম্পন্ন। Audit report-এ source evidence, status, risk/size/client-decision, client questions ও prioritized delivery checklist আছে। Build/deploy/live integrations এবং browser behavior source-only audit-এ প্রমাণ করা যায়নি। এই task-এর hard rule মেনে `AUDIT.md` ছাড়া কোনো file পরিবর্তন করা হয়নি।
