import nodemailer from "nodemailer";
import { createHash } from "node:crypto";
import { connectDB } from "./db.js";
import { rateLimit } from "./rateLimit.js";
import Application from "./models/Application.js";
import Inquiry from "./models/Inquiry.js";
import ServiceConfig from "./models/ServiceConfig.js";
import { getCompany } from "./company.js";

export const EMAIL_LOCALES = ["en", "ar", "bn", "hi", "id"];

const copy = {
  en: { subject: "Your application was received", greeting: "Hello", intro: "We have received your application.", service: "Service", date: "Application date", tracking: "Tracking code", view: "View application", bank: "Bank transfer instructions", bankText: "Please complete the bank transfer using the details below.", later: "We will contact you with the next steps.", footer: "Thank you for choosing us.", stage: "Application update", stageIntro: "Your application status has been updated.", note: "Note" },
  ar: { subject: "تم استلام طلبك", greeting: "مرحباً", intro: "لقد استلمنا طلبك.", service: "الخدمة", date: "تاريخ الطلب", tracking: "رمز التتبع", view: "عرض الطلب", bank: "تعليمات التحويل البنكي", bankText: "يرجى إكمال التحويل البنكي باستخدام البيانات أدناه.", later: "سنتواصل معك بشأن الخطوات التالية.", footer: "شكراً لاختياركم لنا.", stage: "تحديث الطلب", stageIntro: "تم تحديث حالة طلبك.", note: "ملاحظة" },
  bn: { subject: "আপনার আবেদন পাওয়া গেছে", greeting: "প্রিয়", intro: "আপনার আবেদন আমরা পেয়েছি।", service: "সেবা", date: "আবেদনের তারিখ", tracking: "ট্র্যাকিং কোড", view: "আবেদন দেখুন", bank: "ব্যাংক ট্রান্সফারের নির্দেশনা", bankText: "নিচের তথ্য ব্যবহার করে ব্যাংক ট্রান্সফার সম্পন্ন করুন।", later: "পরবর্তী ধাপের জন্য আমরা আপনার সঙ্গে যোগাযোগ করব।", footer: "আমাদের বেছে নেওয়ার জন্য ধন্যবাদ।", stage: "আবেদনের আপডেট", stageIntro: "আপনার আবেদনের অবস্থা আপডেট হয়েছে।", note: "নোট" },
  hi: { subject: "आपका आवेदन प्राप्त हो गया है", greeting: "नमस्ते", intro: "हमें आपका आवेदन मिल गया है।", service: "सेवा", date: "आवेदन की तारीख", tracking: "ट्रैकिंग कोड", view: "आवेदन देखें", bank: "बैंक ट्रांसफर निर्देश", bankText: "नीचे दी गई जानकारी से बैंक ट्रांसफर पूरा करें।", later: "अगले चरणों के लिए हम आपसे संपर्क करेंगे।", footer: "हमें चुनने के लिए धन्यवाद।", stage: "आवेदन अपडेट", stageIntro: "आपके आवेदन की स्थिति अपडेट हुई है।", note: "नोट" },
  id: { subject: "Permohonan Anda Telah Diterima", greeting: "Halo", intro: "Kami telah menerima permohonan Anda.", service: "Layanan", date: "Tanggal permohonan", tracking: "Kode pelacakan", view: "Lihat permohonan", bank: "Petunjuk transfer bank", bankText: "Selesaikan transfer bank menggunakan rincian di bawah.", later: "Kami akan menghubungi Anda untuk langkah berikutnya.", footer: "Terima kasih telah memilih kami.", stage: "Pembaruan permohonan", stageIntro: "Status permohonan Anda telah diperbarui.", note: "Catatan" },
};

function text(value) { return typeof value === "string" ? value : ""; }
export function escapeHtml(value) { return text(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character])); }
export function safeHeader(value) { return text(value).replace(/[\r\n]/g, " ").trim().slice(0, 998); }
function emailAddress(value) { const candidate = safeHeader(value); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate) ? candidate : ""; }
function localeOf(value) { return EMAIL_LOCALES.includes(value) ? value : "en"; }
function dateOf(value, locale) { return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(value)); }
function line(label, value) { return value ? `<tr><td style="padding:6px 0;color:#667085;">${escapeHtml(label)}</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(value)}</td></tr>` : ""; }
function bankLines(details, locale) {
  if (!details) return "";
  const instruction = text(details.instructions?.[locale] || details.instructions?.en);
  return [line("Bank", details.bankName), line("Account name", details.accountName), line("Account number", details.accountNumber), line("IBAN", details.iban), instruction ? `<p style="margin:12px 0 0;">${escapeHtml(instruction)}</p>` : ""].join("");
}

export function buildApplicationEmail({ application, trackingEnabled, baseUrl, bankDetails, company = {} }) {
  const locale = localeOf(application?.applicant?.locale);
  const t = copy[locale];
  const direction = locale === "ar" ? "rtl" : "ltr";
  const code = trackingEnabled ? safeHeader(application.trackingCode) : "";
  const root = String(baseUrl || "").replace(/\/$/, "");
  const trackUrl = code ? `${root}/${locale}/track?trackingCode=${encodeURIComponent(code)}` : "";
  const name = escapeHtml(application?.applicant?.name || t.greeting);
  const service = escapeHtml(application?.service?.name);
  const date = dateOf(application?.createdAt || new Date(), locale);
  const bank = application?.payment?.method === "bankTransfer" ? bankLines(bankDetails, locale) : "";
  const paymentText = application?.payment?.method === "bankTransfer" && bank ? `<h2 style="font-size:18px;margin:28px 0 8px;">${t.bank}</h2><p>${t.bankText}</p><table role="presentation" style="width:100%;border-collapse:collapse;">${bank}</table>` : `<p style="margin-top:20px;">${t.later}</p>`;
  const trackingBlock = code ? `<h2 style="font-size:18px;margin:28px 0 8px;">${t.tracking}</h2><p style="font:700 25px monospace;letter-spacing:3px;background:#f2f4f7;padding:16px;text-align:center;">${escapeHtml(code)}</p><p><a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#6d4aff;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;">${t.view}</a></p>` : "";
  const companyLine = [company.name, company.email, company.phone, company.website].filter(Boolean).map(escapeHtml).join(" · ");
  const html = `<!doctype html><html lang="${locale}" dir="${direction}"><body style="margin:0;background:#f5f7fa;color:#172033;font-family:Arial,sans-serif;line-height:1.55;"><div style="max-width:620px;margin:24px auto;background:#fff;padding:28px;"><p style="color:#6d4aff;font-weight:700;">Emarvision</p><h1 style="font-size:24px;">${escapeHtml(t.greeting)} ${name}</h1><p>${t.intro}</p><table role="presentation" style="width:100%;border-collapse:collapse;">${line(t.service, service)}${line(t.date, date)}</table>${trackingBlock}${paymentText}<p style="margin-top:28px;">${t.footer}</p>${companyLine ? `<hr style="border:0;border-top:1px solid #eaecf0;margin:24px 0;"><p style="font-size:12px;color:#667085;">${companyLine}</p>` : ""}</div></body></html>`;
  const plain = [t.greeting + " " + (application?.applicant?.name || ""), t.intro, `${t.service}: ${application?.service?.name || ""}`, `${t.date}: ${date}`, code ? `${t.tracking}: ${code}\n${t.view}: ${trackUrl}` : "", application?.payment?.method === "bankTransfer" && bankDetails ? `${t.bank}\n${t.bankText}\n${[bankDetails.bankName, bankDetails.accountName, bankDetails.accountNumber, bankDetails.iban, bankDetails.instructions?.[locale] || bankDetails.instructions?.en].filter(Boolean).join("\n")}` : t.later, companyLine].filter(Boolean).join("\n\n");
  return { subject: safeHeader(`${t.subject}${code ? `, ${t.tracking}: ${code}` : ""}`), html, text: plain, locale, direction };
}

export function buildStageEmail({ application, stageName, customerNote }) {
  const locale = localeOf(application?.applicant?.locale); const t = copy[locale]; const name = escapeHtml(application?.applicant?.name || t.greeting);
  const html = `<div dir="${locale === "ar" ? "rtl" : "ltr"}" style="font-family:Arial,sans-serif;line-height:1.55;max-width:620px;margin:auto;"><h1>${escapeHtml(t.stage)}</h1><p>${escapeHtml(t.greeting)} ${name},</p><p>${t.stageIntro}</p><p><strong>${escapeHtml(stageName)}</strong></p>${customerNote ? `<p>${escapeHtml(t.note)}: ${escapeHtml(customerNote)}</p>` : ""}</div>`;
  return { subject: safeHeader(`${t.stage}: ${stageName}`), html, text: `${t.stage}\n\n${t.stageIntro}\n${stageName}${customerNote ? `\n${t.note}: ${customerNote}` : ""}` };
}

export function smtpConfig() {
  const host = safeHeader(process.env.SMTP_HOST); const user = emailAddress(process.env.SMTP_USER); const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  return { host, port, secure: port === 465, auth: { user, pass }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 10000 };
}
function reason(error) { if (error?.responseCode === 535 || error?.code === "EAUTH") return "SMTP authentication failed"; if (error?.code === "ETIMEDOUT" || error?.code === "ESOCKET") return "SMTP connection timed out"; if (error?.responseCode === 552) return "SMTP mailbox limit reached"; return "SMTP delivery failed"; }
function logFailure(_id, why, label = "Application email") { console.error(label + " failed", { reason: why }); }

function isConnectionFailure(error) { return error?.command === "CONN" && ["ECONNECTION", "ETIMEDOUT", "ESOCKET"].includes(error?.code); }

export async function sendMail(config, message, transportFactory = nodemailer.createTransport) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const transporter = transportFactory(config);
    try { return await transporter.sendMail(message); }
    catch (error) { if (attempt === 1 || !isConnectionFailure(error)) throw error; }
    finally { transporter.close(); }
  }
}

export async function sendApplicationEmails(applicationId) {
  await connectDB();
  const application = await Application.findById(applicationId).lean();
  if (!application) return { status: "failed", reason: "Application not found" };
  if (!emailAddress(application.applicant?.email)) { await Application.updateOne({ _id: applicationId, emailStatus: "pending" }, { $set: { emailStatus: "skipped", emailStatusReason: "No customer email address" } }); return { status: "skipped" }; }
  const config = smtpConfig();
  if (!config) { console.info("ইমেইল কনফিগার করা নেই"); await Application.updateOne({ _id: applicationId, emailStatus: "pending" }, { $set: { emailStatus: "skipped", emailStatusReason: "SMTP is not configured" } }); return { status: "skipped" }; }
  const reserved = await Application.findOneAndUpdate({ _id: applicationId, emailStatus: "pending" }, { $set: { emailStatus: "sending", emailStatusReason: "" } }, { new: true }).lean();
  if (!reserved) return { status: "already-processed" };
  const allowed = await rateLimit(`application-email:${createHash("sha256").update(application.applicant.email).digest("hex")}`, 3, 60 * 60 * 1000);
  if (!allowed) { const why = "Hourly email limit reached"; await Application.updateOne({ _id: applicationId }, { $set: { emailStatus: "failed", emailStatusReason: why } }); logFailure(applicationId, why); return { status: "failed", reason: why }; }
  try {
    const serviceConfig = await ServiceConfig.findOne({ productId: application.productId }).select("payment.bankDetails tracking.enabled tracking.stages").lean();
    const company = await getCompany();
    const email = buildApplicationEmail({ application, trackingEnabled: serviceConfig?.tracking?.enabled !== false, baseUrl: process.env.NEXT_PUBLIC_BASE_URL, bankDetails: serviceConfig?.payment?.bankDetails, company: { name: company.legalName || "Emarvision", email: company.supportEmail, phone: company.phone, website: process.env.NEXT_PUBLIC_BASE_URL } });
    await sendMail(config, { from: safeHeader(process.env.EMAIL_FROM || config.auth.user), to: emailAddress(application.applicant.email), replyTo: emailAddress(process.env.EMAIL_REPLY_TO) || undefined, subject: email.subject, html: email.html, text: email.text });
    await Application.updateOne({ _id: applicationId }, { $set: { emailStatus: "sent", emailStatusReason: "", emailSentAt: new Date() } });
    const admin = emailAddress(process.env.ADMIN_NOTIFY_EMAIL);
    if (!admin) console.warn("Application admin notification is not configured");
    else {
      const adminUrl = `${String(process.env.NEXT_PUBLIC_BASE_URL || "").replace(/\/$/, "")}/admin/applications/${applicationId}`;
      try { await sendMail(config, { from: safeHeader(process.env.EMAIL_FROM || config.auth.user), to: admin, subject: safeHeader(`New application: ${application.service?.name || "Service"}`), text: `Service: ${application.service?.name || ""}\nName: ${application.applicant?.name || ""}\nTracking code: ${application.trackingCode}\nAdmin: ${adminUrl}` }); }
      catch (error) { logFailure(applicationId, reason(error), "Application admin notification"); }
    }
    return { status: "sent" };
  } catch (error) { const why = reason(error); await Application.updateOne({ _id: applicationId }, { $set: { emailStatus: "failed", emailStatusReason: why } }); logFailure(applicationId, why); return { status: "failed", reason: why }; }
}

const inquiryCopy = {
  en: { subject: "We've received your message, Emarvision", greeting: "Hello", thanks: "Thank you for contacting us.", received: "We have received your message and our team will contact you soon.", interest: "You asked about", response: "Expected response time", urgent: "For urgent matters, please write to", footer: "Emarvision" },
  ar: { subject: "تم استلام رسالتك، إيمارفيجن", greeting: "مرحباً", thanks: "شكراً لتواصلك معنا.", received: "لقد استلمنا رسالتك وسيتواصل معك فريقنا قريباً.", interest: "استفسارك عن", response: "المدة المتوقعة للرد", urgent: "للأمور العاجلة، يرجى مراسلتنا على", footer: "إيمارفيجن" },
  bn: { subject: "আপনার বার্তা পেয়েছি, Emarvision", greeting: "প্রিয়", thanks: "আমাদের সঙ্গে যোগাযোগ করার জন্য ধন্যবাদ।", received: "আপনার বার্তা আমরা পেয়েছি। আমাদের টিম শিগগির আপনার সঙ্গে যোগাযোগ করবে।", interest: "আপনি জানতে চেয়েছেন", response: "সম্ভাব্য উত্তর দেওয়ার সময়", urgent: "জরুরি বিষয়ে লিখুন", footer: "Emarvision" },
  hi: { subject: "आपका संदेश मिल गया है, Emarvision", greeting: "नमस्ते", thanks: "हमसे संपर्क करने के लिए धन्यवाद।", received: "हमें आपका संदेश मिल गया है। हमारी टीम जल्द ही आपसे संपर्क करेगी।", interest: "आपने पूछा है", response: "संभावित उत्तर का समय", urgent: "जरूरी विषय के लिए लिखें", footer: "Emarvision" },
  id: { subject: "Pesan Anda Telah Kami Terima, Emarvision", greeting: "Halo", thanks: "Terima kasih telah menghubungi kami.", received: "Pesan Anda telah kami terima dan tim kami akan segera menghubungi Anda.", interest: "Anda bertanya tentang", response: "Perkiraan waktu respons", urgent: "Untuk hal mendesak, silakan kirim email ke", footer: "Emarvision" },
};

function inquiryLocale(value) { return EMAIL_LOCALES.includes(value) ? value : "en"; }

export function buildInquiryEmail({ inquiry, responseTime, replyAddress, company = {} }) {
  const locale = inquiryLocale(inquiry?.locale); const t = inquiryCopy[locale]; const rtl = locale === "ar"; const name = escapeHtml(inquiry?.name || t.greeting); const interest = escapeHtml(inquiry?.serviceReference?.title || ""); const timing = escapeHtml(String(responseTime || "").trim().slice(0, 200)); const reply = emailAddress(replyAddress); const companyEmail = emailAddress(company.email);
  const interestBlock = interest ? `<p style="margin:20px 0 0;"><strong>${escapeHtml(t.interest)}:</strong> ${interest}</p>` : "";
  const timeBlock = timing ? `<p style="margin:20px 0 0;"><strong>${escapeHtml(t.response)}:</strong> ${timing}</p>` : "";
  const urgentBlock = reply ? `<p style="margin:20px 0 0;">${escapeHtml(t.urgent)} <a href="mailto:${escapeHtml(reply)}" style="color:#633ee9;">${escapeHtml(reply)}</a>.</p>` : "";
  const companyBlock = [company.name || t.footer, companyEmail, company.phone, company.website].filter(Boolean).map(escapeHtml).join(" · ");
  const html = `<!doctype html><html lang="${locale}" dir="${rtl ? "rtl" : "ltr"}"><body style="margin:0;background:#f5f7fa;color:#172033;font-family:Arial,sans-serif;line-height:1.6;"><div style="max-width:620px;margin:24px auto;background:#fff;padding:28px;border-top:4px solid #633ee9;"><p style="color:#633ee9;font-size:18px;font-weight:700;margin:0 0 24px;">${escapeHtml(t.footer)}</p><h1 style="font-size:24px;margin:0 0 16px;">${escapeHtml(t.greeting)} ${name}</h1><p>${escapeHtml(t.thanks)}</p><p>${escapeHtml(t.received)}</p>${interestBlock}${timeBlock}${urgentBlock}<hr style="border:0;border-top:1px solid #eaecf0;margin:28px 0;"><p style="font-size:12px;color:#667085;margin:0;">${companyBlock}</p></div></body></html>`;
  const plain = [`${t.greeting} ${inquiry?.name || ""}`, t.thanks, t.received, interest ? `${t.interest}: ${inquiry?.serviceReference?.title}` : "", timing ? `${t.response}: ${responseTime}` : "", reply ? `${t.urgent}: ${reply}` : "", companyBlock].filter(Boolean).join("\n\n");
  return { subject: safeHeader(t.subject), html, text: plain, locale, direction: rtl ? "rtl" : "ltr" };
}

export async function checkInquiryEmailRateLimit(email, ipAddress, limiter = rateLimit) {
  const emailHash = createHash("sha256").update(email).digest("hex"); const ipHash = createHash("sha256").update(String(ipAddress)).digest("hex");
  if (!(await limiter(`inquiry-email-recipient-hour:${emailHash}`, 1, 60 * 60 * 1000))) return { allowed: false, reason: "Recipient hourly limit reached" };
  if (!(await limiter(`inquiry-email-recipient-day:${emailHash}`, 2, 24 * 60 * 60 * 1000))) return { allowed: false, reason: "Recipient daily limit reached" };
  if (!(await limiter(`inquiry-email-ip:${ipHash}`, 5, 60 * 60 * 1000))) return { allowed: false, reason: "IP hourly limit reached" };
  return { allowed: true };
}

export async function sendInquiryAutoReply(inquiryId, ipAddress = "unknown") {
  await connectDB(); const inquiry = await Inquiry.findById(inquiryId).lean(); if (!inquiry) return { status: "failed", reason: "Inquiry not found" };
  if (process.env.EMAIL_INQUIRY_AUTOREPLY === "false") { await Inquiry.updateOne({ _id: inquiryId, autoReplyStatus: "pending" }, { $set: { autoReplyStatus: "skipped", autoReplyReason: "Auto-reply is disabled" } }); return { status: "skipped" }; }
  if (!emailAddress(inquiry.email)) { await Inquiry.updateOne({ _id: inquiryId, autoReplyStatus: "pending" }, { $set: { autoReplyStatus: "skipped", autoReplyReason: "Invalid recipient address" } }); return { status: "skipped" }; }
  const config = smtpConfig(); if (!config) { console.info("Inquiry email config is not configured"); await Inquiry.updateOne({ _id: inquiryId, autoReplyStatus: "pending" }, { $set: { autoReplyStatus: "skipped", autoReplyReason: "SMTP is not configured" } }); return { status: "skipped" }; }
  const reserved = await Inquiry.findOneAndUpdate({ _id: inquiryId, autoReplyStatus: "pending" }, { $set: { autoReplyStatus: "sending", autoReplyReason: "" } }, { new: true }).lean(); if (!reserved) return { status: "already-processed" };
  try {
    const limit = await checkInquiryEmailRateLimit(inquiry.email, ipAddress); if (!limit.allowed) throw Object.assign(new Error(), { deliveryReason: limit.reason, deliveryStatus: "skipped" });
    const company = await getCompany();
    const replyAddress = company.supportEmail || process.env.EMAIL_REPLY_TO || process.env.SMTP_USER;
    const email = buildInquiryEmail({ inquiry, responseTime: process.env.INQUIRY_RESPONSE_TIME, replyAddress, company: { name: company.legalName || "Emarvision", email: company.supportEmail, phone: company.phone, website: process.env.NEXT_PUBLIC_BASE_URL } });
    await sendMail(config, { from: safeHeader(process.env.EMAIL_FROM || config.auth.user), to: emailAddress(inquiry.email), replyTo: emailAddress(company.supportEmail || process.env.EMAIL_REPLY_TO) || undefined, subject: email.subject, html: email.html, text: email.text });
    await Inquiry.updateOne({ _id: inquiryId }, { $set: { autoReplyStatus: "sent", autoReplyReason: "", autoReplySentAt: new Date() } }); return { status: "sent" };
  } catch (error) { const why = error.deliveryReason || reason(error); const status = error.deliveryStatus || "failed"; await Inquiry.updateOne({ _id: inquiryId }, { $set: { autoReplyStatus: status, autoReplyReason: why } }); if (status === "failed") logFailure(inquiryId, why, "Inquiry auto-reply"); return { status, reason: why }; }
}

export async function sendStageEmail(applicationId, historyId) {
  await connectDB(); const application = await Application.findById(applicationId).lean(); if (!application || !emailAddress(application.applicant?.email)) return;
  const config = smtpConfig(); if (!config) return;
  const history = application.history?.find((item) => String(item._id) === String(historyId)); if (!history || !history.customerNote) return;
  const serviceConfig = await ServiceConfig.findOne({ productId: application.productId }).select("tracking.stages").lean(); const stage = serviceConfig?.tracking?.stages?.find((item) => item.key === history.stage); const email = buildStageEmail({ application, stageName: stage?.name?.[application.applicant.locale] || stage?.name?.en || history.stage, customerNote: history.customerNote });
  try { await sendMail(config, { from: safeHeader(process.env.EMAIL_FROM || config.auth.user), to: emailAddress(application.applicant.email), subject: email.subject, html: email.html, text: email.text }); } catch (error) { logFailure(applicationId, reason(error)); }
}
