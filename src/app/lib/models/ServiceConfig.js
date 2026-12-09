import mongoose from "mongoose";

const LocalizedStringSchema = new mongoose.Schema(
  { en: { type: String, default: "" }, ar: { type: String, default: "" }, bn: { type: String, default: "" }, hi: { type: String, default: "" }, id: { type: String, default: "" } },
  { _id: false }
);

const GalleryImageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, alt: { type: LocalizedStringSchema, default: () => ({}) } },
  { _id: true }
);

const FaqSchema = new mongoose.Schema(
  { question: { type: LocalizedStringSchema, default: () => ({}) }, answer: { type: LocalizedStringSchema, default: () => ({}) } },
  { _id: true }
);

const DocumentRequirementSchema = new mongoose.Schema(
  { name: { type: LocalizedStringSchema, default: () => ({}) }, description: { type: LocalizedStringSchema, default: () => ({}) }, required: { type: Boolean, default: false }, allowedTypes: { type: [String], enum: ["pdf", "jpg", "png"], default: ["pdf", "jpg", "png"] }, maxFileSizeMb: { type: Number, min: 1, max: 100, default: 10 } },
  { _id: true }
);

const PackageSchema = new mongoose.Schema(
  { name: { type: LocalizedStringSchema, default: () => ({}) }, description: { type: LocalizedStringSchema, default: () => ({}) }, price: { type: Number, min: 0, default: 0 } },
  { _id: true }
);

const FormOptionSchema = new mongoose.Schema(
  { label: { type: LocalizedStringSchema, default: () => ({}) }, value: { type: String, default: "" } },
  { _id: true }
);

const FormFieldSchema = new mongoose.Schema(
  { type: { type: String, enum: ["short_text", "long_text", "number", "email", "phone", "select", "radio", "checkbox", "date", "file"], required: true }, label: { type: LocalizedStringSchema, default: () => ({}) }, placeholder: { type: LocalizedStringSchema, default: () => ({}) }, required: { type: Boolean, default: false }, options: { type: [FormOptionSchema], default: [] } },
  { _id: true }
);

const StageSchema = new mongoose.Schema(
  { key: { type: String, required: true }, name: { type: LocalizedStringSchema, default: () => ({}) }, visibleToCustomer: { type: Boolean, default: true } },
  { _id: true }
);

const ServiceConfigSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true, index: true },
    description: { enabled: { type: Boolean, default: true }, short: { type: LocalizedStringSchema, default: () => ({}) }, long: { type: LocalizedStringSchema, default: () => ({}) }, gallery: { type: [GalleryImageSchema], default: [] }, faqs: { type: [FaqSchema], default: [] }, status: { type: String, enum: ["active", "draft", "hidden"], default: "draft" } },
    documents: { enabled: { type: Boolean, default: false }, items: { type: [DocumentRequirementSchema], default: [] } },
    pricing: { enabled: { type: Boolean, default: true }, mode: { type: String, enum: ["fixed", "contact"], default: "fixed" }, basePrice: { type: Number, min: 0, default: 0 }, oldPrice: { type: Number, min: 0, default: null }, currency: { type: String, default: "SAR" }, vat: { enabled: { type: Boolean, default: false }, type: { type: String, enum: ["percentage", "fixed"], default: "percentage" }, value: { type: Number, min: 0, default: 0 } }, extraFee: { enabled: { type: Boolean, default: false }, type: { type: String, enum: ["percentage", "fixed"], default: "fixed" }, value: { type: Number, min: 0, default: 0 } }, packages: { type: [PackageSchema], default: [] } },
    applicationForm: { enabled: { type: Boolean, default: false }, fields: { type: [FormFieldSchema], default: [] } },
    payment: { enabled: { type: Boolean, default: false }, methods: { onlineCard: { type: Boolean, default: false }, bankTransfer: { type: Boolean, default: false }, deferred: { type: Boolean, default: false } }, collection: { type: String, enum: ["full", "deposit"], default: "full" }, deposit: { type: { type: String, enum: ["percentage", "fixed"], default: "percentage" }, value: { type: Number, min: 0, default: 0 } }, bankDetails: { bankName: { type: String, default: "" }, accountName: { type: String, default: "" }, accountNumber: { type: String, default: "" }, iban: { type: String, default: "" }, instructions: { type: LocalizedStringSchema, default: () => ({}) } } },
    tracking: { enabled: { type: Boolean, default: true }, stages: { type: [StageSchema], default: [] } },
  },
  { timestamps: true }
);

export default mongoose.models.ServiceConfig || mongoose.model("ServiceConfig", ServiceConfigSchema);
