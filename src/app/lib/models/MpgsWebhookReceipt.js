import mongoose from "mongoose";

const MpgsWebhookReceiptSchema = new mongoose.Schema({
  notificationId: { type: String, required: true, unique: true },
  orderId: { type: String, required: true },
  applicationId: { type: String, required: true },
  state: { type: String, enum: ["processing", "retry", "processed"], required: true },
  processingAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.models.MpgsWebhookReceipt || mongoose.model("MpgsWebhookReceipt", MpgsWebhookReceiptSchema);
