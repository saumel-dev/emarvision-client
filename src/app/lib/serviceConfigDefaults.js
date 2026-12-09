export const SERVICE_LANGUAGES = ["en", "ar", "bn", "hi", "id"];

export function localizedString(value = "") {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return Object.fromEntries(SERVICE_LANGUAGES.map((language) => [
      language,
      typeof value[language] === "string" ? value[language] : "",
    ]));
  }
  return Object.fromEntries(SERVICE_LANGUAGES.map((language) => [language, ""]));
}

function localized(values) {
  return Object.fromEntries(SERVICE_LANGUAGES.map((language) => [language, values[language] ?? ""]));
}

export function createDefaultServiceConfig(productId, basePrice = 0) {
  return {
    productId: String(productId),
    description: {
      enabled: true,
      short: localizedString(),
      long: localizedString(),
      gallery: [],
      faqs: [],
      status: "draft",
    },
    documents: { enabled: false, items: [] },
    pricing: {
      enabled: true,
      mode: "fixed",
      basePrice: Number(basePrice) || 0,
      oldPrice: null,
      currency: "SAR",
      vat: { enabled: false, type: "percentage", value: 0 },
      extraFee: { enabled: false, type: "fixed", value: 0 },
      packages: [],
    },
    applicationForm: { enabled: false, fields: [] },
    payment: {
      enabled: false,
      methods: { onlineCard: false, bankTransfer: false, deferred: false },
      collection: "full",
      deposit: { type: "percentage", value: 0 },
      bankDetails: {
        bankName: "",
        accountName: "",
        accountNumber: "",
        iban: "",
        instructions: localizedString(),
      },
    },
    tracking: {
      enabled: true,
      stages: [
        { key: "received", name: localized({ en: "Received", ar: "تم الاستلام", bn: "গ্রহণ করা হয়েছে", hi: "प्राप्त हुआ", id: "Diterima" }), visibleToCustomer: true },
        { key: "documents-review", name: localized({ en: "Documents Review", ar: "مراجعة المستندات", bn: "ডকুমেন্ট পর্যালোচনা", hi: "दस्तावेज़ समीक्षा", id: "Pemeriksaan Dokumen" }), visibleToCustomer: true },
        { key: "in-process", name: localized({ en: "In Process", ar: "قيد المعالجة", bn: "প্রক্রিয়াধীন", hi: "प्रक्रिया में", id: "Sedang Diproses" }), visibleToCustomer: true },
        { key: "completed", name: localized({ en: "Completed", ar: "مكتمل", bn: "সম্পন্ন", hi: "पूर्ण", id: "Selesai" }), visibleToCustomer: true },
      ],
    },
  };
}
