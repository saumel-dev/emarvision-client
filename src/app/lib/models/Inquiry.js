import mongoose from "mongoose";

const InquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    company: { type: String, default: "" },
    email: { type: String, required: true },
    phone: { type: String, default: "" },
    interest: { type: String, default: "" },
    message: { type: String, default: "" },
    serviceReference: { productId: { type: String, default: "" }, title: { type: String, default: "" } },
    locale: { type: String, enum: ["en", "ar", "bn", "hi", "id"], default: "en" },
    autoReplyStatus: { type: String, enum: ["pending", "sending", "sent", "failed", "skipped"], default: "pending", index: true },
    autoReplyReason: { type: String, default: "" },
    autoReplySentAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["new", "in_progress", "closed"],
      default: "new",
    },
  },
  { timestamps: true }
);

export default mongoose.models.Inquiry ||
  mongoose.model("Inquiry", InquirySchema);
