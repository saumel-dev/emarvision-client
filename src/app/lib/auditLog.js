import { after } from "next/server";
import AuditLog from "@/app/lib/models/AuditLog";
import { safeLog } from "@/app/lib/safeLog";

const ACTIONS = new Set([
  "application_stage_changed", "application_payment_status_changed", "application_document_deleted", "admin_removed",
  "applications_exported", "inquiries_exported", "admin_deactivated", "admin_activated", "record_deleted", "branding_logo_updated", "branding_logo_reset",
]);
const RESOURCES = new Set([
  "application", "document", "inquiry", "client", "project", "product", "admin_user",
  "applications_export", "inquiries_export", "branding",
]);
const SAFE_VALUE = /^[A-Za-z0-9_-]{1,80}$/;
const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;

export function cleanAuditEvent(event) {
  if (!event || !ACTIONS.has(event.action) || !RESOURCES.has(event.resourceType)) return null;
  const actorId = typeof event.actorId === "string" && SAFE_ID.test(event.actorId) ? event.actorId : "";
  if (!actorId) return null;
  const recordId = typeof event.recordId === "string" && SAFE_ID.test(event.recordId) ? event.recordId : "";
  const before = typeof event.before === "string" && SAFE_VALUE.test(event.before) ? event.before : "";
  const next = typeof event.after === "string" && SAFE_VALUE.test(event.after) ? event.after : "";
  return { actorId, action: event.action, resourceType: event.resourceType, recordId, before, after: next };
}

export function createAuditLogWriter({ create, logger = console.error }) {
  return async (event) => {
    const cleaned = cleanAuditEvent(event);
    if (!cleaned) return;
    try {
      await create(cleaned);
    } catch (error) {
      try { safeLog(logger, "Admin audit log write failed", error); } catch { /* Logging must never affect the primary operation. */ }
    }
  };
}

export const writeAuditLog = createAuditLogWriter({ create: (event) => AuditLog.create(event) });

export function scheduleAuditLog(event) {
  try {
    after(() => writeAuditLog(event));
  } catch (error) {
    try { safeLog(console.error, "Admin audit log scheduling failed", error); } catch { /* Preserve the primary response. */ }
  }
}
