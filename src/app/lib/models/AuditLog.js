import mongoose from "mongoose";

const AuditLogSchema = new mongoose.Schema({
  actorId: { type: String, required: true },
  action: { type: String, required: true, enum: ["application_stage_changed", "application_payment_status_changed", "application_document_deleted", "applications_exported", "inquiries_exported", "admin_created", "admin_deactivated", "admin_activated", "record_deleted"] },
  resourceType: { type: String, required: true, enum: ["application", "document", "inquiry", "client", "project", "product", "admin_user", "applications_export", "inquiries_export"] },
  recordId: { type: String, default: "" },
  before: { type: String, default: "" },
  after: { type: String, default: "" },
}, { timestamps: { createdAt: true, updatedAt: false } });

AuditLogSchema.index({ createdAt: -1, _id: -1 }, { name: "auditlogs_createdAt_id_desc" });

export default mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema);
