# Admin ব্যবহার নির্দেশিকা

এই নির্দেশিকা admin panel-এর বর্তমান সুবিধাগুলো বোঝায়। Customer-এর আসল তথ্য শুধু প্রয়োজনমতো দেখুন বা ডাউনলোড করুন; নিরাপদে রাখুন, বাইরে পাঠাবেন না। Admin কাজ হলে Audit log-এ কিছু কাজের রেকর্ড হতে পারে।

## ১. Login

1. Admin login screen খুলুন (`/admin/login`)।
2. আপনার admin account-এর email ও password দিন, তারপর **Sign in** চাপুন।
3. Login না হলে account চালু আছে কি না admin owner-এর কাছে যাচাই করুন। Public signup বন্ধ; login screen থেকে নতুন admin account খোলা যায় না।

## ২. Service দেখা ও সেটিং বদল

1. পাশের menu থেকে **Services** খুলুন (`/admin/services`)। এখানে আগে থেকে থাকা service-গুলোর নাম, category, config status ও website price দেখা যায়।
2. যে service বদলাবেন তার **Manage** চাপুন।
3. উপরের tab থেকে প্রয়োজনীয় অংশ বাছুন: **Description**, **Documents**, **Pricing**, **Application Form**, **Payment**, বা **Tracking**।
4. যে ভাষার লেখা বদলাবেন সেই ভাষা বেছে লিখুন। ছবি, FAQ, document requirement, price/package, application field এবং tracking stage-ও সংশ্লিষ্ট tab-এ বদলানো যায়।
5. **Save section** চাপুন। প্রতিটি tab আলাদা করে save হয়। পর্দায় **Live on website** না দেখালে পরিবর্তন customer-কে দেখানো হচ্ছে—এমন ধরে নেবেন না।

**Payment tab:** বর্তমান code-এ service-এর payment settings save করার সময় online card ও pay-later বন্ধ রাখা হয়। Bank transfer-ই configured customer payment method। MPGS এখন বন্ধ; sandbox বা live end-to-end payment পরীক্ষা হয়নি। তাই card payment বা Tabby চালু আছে বলে customer-কে বলবেন না।

## ৩. আবেদন দেখা ও stage বদল

1. **Applications** খুলুন (`/admin/applications`)। Tracking code, applicant, service, stage ও payment status দেখা যায়।
2. দরকার হলে tracking code/name/phone/email দিয়ে খুঁজুন; service, stage বা payment status filter দিন। একবারে ২০টির মতো entry দেখায়; **Previous/Next** দিয়ে পরের পৃষ্ঠা দেখুন।
3. **View** চাপলে আবেদন বিস্তারিত খুলবে।
4. **Update stage** থেকে নতুন stage বাছুন। **Customer-visible note** customer-এর tracking view-তে দেখাতে পারে; এখানে শুধু customer-কে পাঠানোর উপযুক্ত লেখা দিন। **Internal note** শুধু admin-দের কাজের জন্য। এরপর **Save stage & notes** চাপুন।

### Payment status

- **Mark paid** ও **Reject payment** কেবল bank transfer-এর জন্য। Bank slip/documents দেখে প্রয়োজনীয় যাচাইয়ের পরেই status বদলান।
- ভুল করে bank transfer-কে paid করলে **Reset to pending** চাপার আগে confirmation দিতে হয়; পরিবর্তন audit log-এ রেকর্ড হয়।
- এই controls কোনো টাকা ফেরত পাঠায় না। Refund চাইলে নিজস্ব অনুমোদিত refund process অনুসরণ করুন; MPGS refund flow এই admin screen-এ নেই।
- MPGS application থাকলে admin payment status হাতে বদলাতে পারে না। Gateway ও database-এর real-world verification এখানে চালানো হয়নি।

## ৪. আবেদন document খোলা বা মুছা

1. Application detail-এর **Documents** অংশে document-এর নাম দেখুন। **Open signed URL** বা bank slip-এর **Review slip** চাপলে সীমিত সময়ের signed link দিয়ে document খোলে। Pop-up বন্ধ থাকলে browser-এ অনুমতি দিতে হতে পারে।
2. ভুল/অপ্রয়োজনীয় document সরাতে **Delete all documents** চাপুন। Confirmation-এ সম্মতি দিলে ওই application-এর সব document এবং bank slip মুছে ফেলার চেষ্টা হয়।
3. এটি স্থায়ী কাজ; মুছে যাওয়া item আবার খোলা যায় না। শুধু প্রয়োজন নিশ্চিত হলে করুন। কোনোটি মুছতে ব্যর্থ হলে page-এ ফল দেখানো হয়।

## ৫. Inquiry দেখা ও উত্তর

1. **Inquiries** খুলুন (`/admin/inquiries`)। **All**, **New**, **In Progress**, বা **Closed** দিয়ে filter করুন; search-এ নাম/email/company দিয়ে খুঁজুন।
2. **View** চাপলে inquiry-এর message ও contact details খুলবে।
3. **Update status** থেকে `new`, `in_progress`, বা `closed` বাছুন।
4. **Reply** চাপলে আপনার email app-এ ওই inquiry-র email ঠিকানায় reply draft খুলবে; email পাঠানো admin-এর নিজস্ব email app/provider-এর মাধ্যমে হয়।
5. Auto-reply-এর status/আবার পাঠানোর control থাকলে সেটি inquiry detail-এ দেখা যায়। Email provider/configuration ঠিক না থাকলে পাঠানো নাও হতে পারে।
6. Inquiry মুছতে delete button ব্যবহার করলে confirmation দেখুন—delete স্থায়ী হতে পারে।

## ৬. CSV export

- **Applications** page-এ **Export CSV** চাপলে বর্তমান search ও service/stage/payment filters অনুযায়ী export হয়; page number export-কে সীমাবদ্ধ করে না।
- **Inquiries** page-এ **Export CSV** চাপলে inquiry export হয়।
- দুই export-এই সর্বোচ্চ ৫,০০০ record-এর সীমা আছে। বেশি হলে server error দেখাতে পারে; filter আরও নির্দিষ্ট করে আবার export করুন।
- CSV-তে customer/application তথ্য থাকতে পারে। কেবল অনুমোদিত কাজে ব্যবহার, নিরাপদে সংরক্ষণ এবং প্রয়োজন শেষে প্রতিষ্ঠানের নিয়ম অনুযায়ী মুছুন।

## ৭. Admin user-দের access

1. **Admin users** খুলুন (`/admin/users`)। এখানে admin নাম, email ও Active/Disabled অবস্থা দেখা যায়।
2. কাউকে access বন্ধ করতে **Deactivate** চাপুন, নাম মিলিয়ে confirmation দিন। পরে **Activate** দিয়ে আবার চালু করা যায়।
3. এই page-এ নতুন user তৈরি হয় না। Account তৈরি/role দেওয়া admin owner-এর নিয়ন্ত্রিত setup command দিয়ে করতে হয়—নিজে terminal বা database command চালাবেন না।
4. নিজের বা একমাত্র জরুরি admin account deactivate করার আগে owner-এর সঙ্গে নিশ্চিত করুন যেন কেউ access হারিয়ে না ফেলে।

### নতুন admin-এর password

- নতুন admin যোগ করার সময় owner একটি অস্থায়ী password দেন। এটি শুধু account তৈরির অনুরোধে ব্যবহার হয়; password বা তার hash আলাদা নথি, database field বা log-এ রাখা হয় না।
- অস্থায়ী password admin-কে নিরাপদ পথে দিন। admin প্রথম সুযোগে **Settings → Change Password** থেকে নতুন password দেবেন। বর্তমান password-ই নতুন password হিসেবে দিলে server পরিবর্তনটি গ্রহণ করবে না।
- password বদলালে বর্তমান login চালু থাকে, কিন্তু অন্য device/session-গুলো server থেকে বাতিল হয়।
- password বা login code chat, email thread, screenshot বা support ticket-এ পাঠাবেন না।

## ৮. Audit log দেখা

1. **Audit log** খুলুন (`/admin/audit-logs`)।
2. এখানে সময়, admin, action, target type ও target ID-সহ read-only তালিকা দেখা যায়। নতুন entry আগে আসে; প্রতি page-এ সর্বোচ্চ ৫০টি entry। **Previous/Next** দিয়ে পৃষ্ঠা বদলান, **Refresh** দিয়ে আবার load করুন।
3. এটি সম্পাদনা বা delete করার screen নয়। সব admin কাজ এখানে আসে—এমন নিশ্চয়তা নেই; code-এ নির্দিষ্ট কিছু সফল action-ই log করা হয়।

## সহায়তা

কাজ ব্যর্থ হলে page-এর নিরাপদ error message পড়ে একবার retry করুন। Customer document বা password পাঠাবেন না; সমস্যা জানাতে হলে ব্যক্তিগত তথ্য/secret বাদ দিয়ে admin owner-কে জানান।
