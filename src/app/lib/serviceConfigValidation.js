import { SERVICE_LANGUAGES, localizedString } from "./serviceConfigDefaults.js";

const fieldTypes = ["short_text", "long_text", "number", "email", "phone", "select", "radio", "checkbox", "date", "file"];
const fileTypes = ["pdf", "jpg", "png"];
const statuses = ["active", "draft", "hidden"];

function text(value, max = 12000) {
  if (typeof value !== "string") throw new Error("Text values must be strings.");
  const clean = value.trim();
  if (clean.length > max) throw new Error(`Text values must be under ${max} characters.`);
  return clean;
}

function number(value, label, max = 1000000000) {
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0 || result > max) throw new Error(`${label} must be a valid positive number.`);
  return result;
}

function bool(value, label) {
  if (typeof value !== "boolean") throw new Error(`${label} must be true or false.`);
  return value;
}

export function cleanLocalized(value, max = 12000) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Localized content must be an object.");
  return Object.fromEntries(SERVICE_LANGUAGES.map((language) => [language, text(value[language] ?? "", max)]));
}

function cleanGallery(items) {
  if (!Array.isArray(items) || items.length > 30) throw new Error("Gallery must contain at most 30 images.");
  return items.map((item) => {
    let url;
    try { url = new URL(text(item.url, 2048)); } catch { throw new Error("Gallery image URL is invalid."); }
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") throw new Error("Gallery images must be hosted on Cloudinary.");
    return { url: url.toString(), alt: cleanLocalized(item.alt, 300) };
  });
}

function cleanFaqs(items) {
  if (!Array.isArray(items) || items.length > 50) throw new Error("FAQ list is invalid.");
  return items.map((item) => ({ question: cleanLocalized(item.question, 500), answer: cleanLocalized(item.answer, 5000) }));
}

function cleanDocuments(items) {
  if (!Array.isArray(items) || items.length > 50) throw new Error("Document list is invalid.");
  return items.map((item) => {
    if (!Array.isArray(item.allowedTypes) || item.allowedTypes.length < 1 || item.allowedTypes.some((type) => !fileTypes.includes(type))) throw new Error("Each document needs valid allowed file types.");
    return { name: cleanLocalized(item.name, 300), description: cleanLocalized(item.description, 1000), required: bool(item.required, "Document required"), allowedTypes: [...new Set(item.allowedTypes)], maxFileSizeMb: Math.min(4, number(item.maxFileSizeMb, "Maximum file size", 100) || 1) };
  });
}

function cleanPackages(items) {
  if (!Array.isArray(items) || items.length > 10) throw new Error("There can be at most 10 packages.");
  return items.map((item) => ({ name: cleanLocalized(item.name, 300), description: cleanLocalized(item.description, 2000), price: number(item.price, "Package price") }));
}

function cleanFormFields(items) {
  if (!Array.isArray(items) || items.length > 50) throw new Error("Form field list is invalid.");
  return items.map((item) => {
    if (!fieldTypes.includes(item.type)) throw new Error("Form field type is invalid.");
    const options = Array.isArray(item.options) ? item.options.map((option) => ({ label: cleanLocalized(option.label, 300), value: text(option.value, 100) })) : [];
    if (["select", "radio", "checkbox"].includes(item.type) && options.length === 0) throw new Error("Choice fields need at least one option.");
    return { type: item.type, label: cleanLocalized(item.label, 300), placeholder: cleanLocalized(item.placeholder, 300), required: bool(item.required, "Field required"), options };
  });
}

function cleanStages(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) throw new Error("Tracking needs between 1 and 30 stages.");
  return items.map((item, index) => ({ key: text(item.key || `stage-${index + 1}`, 80).toLowerCase().replace(/[^a-z0-9-]+/g, "-"), name: cleanLocalized(item.name, 300), visibleToCustomer: bool(item.visibleToCustomer, "Stage visibility") }));
}

export function cleanSection(section, input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Section data is invalid.");
  if (section === "description") return { enabled: bool(input.enabled, "Description enabled"), short: cleanLocalized(input.short), long: cleanLocalized(input.long), gallery: cleanGallery(input.gallery), faqs: cleanFaqs(input.faqs), status: statuses.includes(input.status) ? input.status : (() => { throw new Error("Description status is invalid."); })() };
  if (section === "documents") return { enabled: bool(input.enabled, "Documents enabled"), items: cleanDocuments(input.items) };
  if (section === "pricing") return { enabled: bool(input.enabled, "Pricing enabled"), mode: ["fixed", "contact"].includes(input.mode) ? input.mode : (() => { throw new Error("Pricing mode is invalid."); })(), basePrice: number(input.basePrice, "Base price"), oldPrice: input.oldPrice === null || input.oldPrice === "" ? null : number(input.oldPrice, "Old price"), currency: text(input.currency, 10).toUpperCase(), vat: { enabled: bool(input.vat?.enabled, "VAT enabled"), type: ["percentage", "fixed"].includes(input.vat?.type) ? input.vat.type : "percentage", value: number(input.vat?.value ?? 0, "VAT") }, extraFee: { enabled: bool(input.extraFee?.enabled, "Extra fee enabled"), type: ["percentage", "fixed"].includes(input.extraFee?.type) ? input.extraFee.type : "fixed", value: number(input.extraFee?.value ?? 0, "Extra fee") }, packages: cleanPackages(input.packages) };
  if (section === "applicationForm") return { enabled: bool(input.enabled, "Application form enabled"), fields: cleanFormFields(input.fields) };
  if (section === "payment") return { enabled: bool(input.enabled, "Payment enabled"), methods: { onlineCard: bool(input.methods?.onlineCard, "Online card payment"), bankTransfer: bool(input.methods?.bankTransfer, "Bank transfer"), deferred: bool(input.methods?.deferred, "Deferred payment") }, collection: ["full", "deposit"].includes(input.collection) ? input.collection : (() => { throw new Error("Payment collection mode is invalid."); })(), deposit: { type: ["percentage", "fixed"].includes(input.deposit?.type) ? input.deposit.type : "percentage", value: number(input.deposit?.value ?? 0, "Deposit") }, bankDetails: { bankName: text(input.bankDetails?.bankName ?? "", 200), accountName: text(input.bankDetails?.accountName ?? "", 200), accountNumber: text(input.bankDetails?.accountNumber ?? "", 100), iban: text(input.bankDetails?.iban ?? "", 100), instructions: cleanLocalized(input.bankDetails?.instructions ?? localizedString(), 2000) } };
  if (section === "tracking") return { enabled: bool(input.enabled, "Tracking enabled"), stages: cleanStages(input.stages) };
  throw new Error("Unknown service configuration section.");
}
