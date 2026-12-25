import mongoose from "mongoose";
import { PAYMENT_STATUSES } from "@/app/lib/paymentState";

const AnswerSchema = new mongoose.Schema({ fieldId: { type: String, required: true }, label: { type: String, required: true }, type: { type: String, required: true }, value: { type: mongoose.Schema.Types.Mixed } }, { _id: false });
const DocumentSchema = new mongoose.Schema({ requirementId: String, name: String, publicId: String, resourceType: String, format: String, version: Number, bytes: Number, deletedAt: { type: Date, default: null } }, { _id: false });
const HistorySchema = new mongoose.Schema({ stage: { type: String, required: true }, changedAt: { type: Date, default: Date.now }, changedBy: { type: String, required: true }, customerNote: { type: String, default: "" }, internalNote: { type: String, default: "" } }, { _id: true });
const MpgsAttemptSchema = new mongoose.Schema({ orderId: { type: String, required: true }, sessionId: { type: String, default: "" }, successIndicator: { type: String, default: "" }, amount: { type: Number, required: true }, currency: { type: String, enum: ["SAR"], default: "SAR" }, state: { type: String, enum: ["initiating", "initiated", "pending", "unknown", "failed", "cancelled", "paid"], default: "initiating" }, gatewayStatus: { type: String, default: "" }, transactionId: { type: String, default: "" }, duplicateCharge: { type: Boolean, default: false }, createdAt: { type: Date, default: Date.now }, checkedAt: { type: Date, default: null } }, { _id: false });

const ApplicationSchema = new mongoose.Schema({
  productId: { type: String, required: true, index: true },
  service: { name: { type: String, required: true }, packageId: { type: String, default: "" }, packageName: { type: String, default: "" }, pricing: { base: { type: Number, required: true }, vat: { type: Number, required: true }, fee: { type: Number, required: true }, total: { type: Number, required: true }, deposit: { type: Number, required: true }, currency: { type: String, required: true } } },
  answers: { type: [AnswerSchema], default: [] }, documents: { type: [DocumentSchema], default: [] },
  applicant: { name: { type: String, required: true }, phone: { type: String, default: "" }, email: { type: String, default: "" }, locale: { type: String, enum: ["en", "ar", "bn", "hi", "id"], required: true } },
  emailStatus: { type: String, enum: ["pending", "sending", "sent", "failed", "skipped"], default: "pending", index: true }, emailStatusReason: { type: String, default: "" }, emailSentAt: { type: Date, default: null },
  trackingCode: { type: String, required: true, unique: true, index: true }, idempotencyKey: { type: String, trim: true }, idempotencyHash: { type: String }, idempotencyResponse: { type: mongoose.Schema.Types.Mixed }, stage: { type: String, required: true, index: true }, history: { type: [HistorySchema], default: [] },
  payment: { method: { type: String, enum: ["bankTransfer", "deferred", "onlineCard", "none"], default: "none" }, status: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true }, amount: { type: Number, required: true }, mpgsOrderId: { type: String, default: "" }, mpgsSessionId: { type: String, default: "" }, mpgsSuccessIndicator: { type: String, default: "" }, mpgsAttempts: { type: [MpgsAttemptSchema], default: [] }, bankSlip: { type: DocumentSchema, default: null }, verifiedBy: { type: String, default: "" }, verifiedAt: { type: Date, default: null } },
}, { timestamps: { createdAt: true, updatedAt: true } });
ApplicationSchema.index({ createdAt: -1 });
ApplicationSchema.index({ productId: 1, stage: 1, "payment.status": 1, createdAt: -1 });
ApplicationSchema.index({ "applicant.email": 1 });
ApplicationSchema.index({ "applicant.phone": 1 });
ApplicationSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true, name: "applications_idempotencyKey_unique" });

export default mongoose.models.Application || mongoose.model("Application", ApplicationSchema);
