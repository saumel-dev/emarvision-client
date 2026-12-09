import mongoose from "mongoose";

const ApplicationUploadSchema = new mongoose.Schema({
  ownerHash: { type: String, required: true, index: true },
  serviceId: { type: String, required: true, index: true },
  kind: { type: String, enum: ["document", "bankSlip"], required: true },
  requirementId: { type: String, default: "" },
  name: { type: String, required: true },
  publicId: { type: String, required: true, unique: true },
  resourceType: { type: String, enum: ["image", "raw"], required: true },
  format: { type: String, required: true },
  version: { type: Number, required: true },
  bytes: { type: Number, required: true },
  consumedBy: { type: String, default: null, index: true },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), index: { expires: 0 } },
}, { timestamps: true });

export default mongoose.models.ApplicationUpload || mongoose.model("ApplicationUpload", ApplicationUploadSchema);
