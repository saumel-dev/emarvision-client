"use client";

import { useState } from "react";
import { adminUiException } from "@/app/lib/adminUiErrors";

export default function InquiryAutoReplyButton({ id, initialStatus }) {
  const [status, setStatus] = useState(initialStatus || "pending"); const [reason, setReason] = useState(initialStatus === "failed" ? "The email could not be sent." : ""); const [busy, setBusy] = useState(false);
  const resend = async () => { setBusy(true); setReason(""); try { const response = await fetch(`/api/admin/inquiries/${id}/email`, { method: "POST" }); const value = await response.json(); if (!response.ok) throw adminUiException(response.status, value, "Could not send the auto-reply. Please try again."); setStatus(value.status); setReason(value.status === "failed" ? "The email could not be sent." : ""); } catch (error) { setReason(error.safeForAdmin ? error.message : "Could not send the auto-reply. Please try again."); } finally { setBusy(false); } };
  return <div className="rounded-2xl border border-white/10 bg-[#1D1929] p-5"><h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-white/40">Auto-reply email</h2><p className="text-sm text-white">Status: {status}</p>{reason && <p className="mt-1 text-xs text-red-300">{reason}</p>}{["failed", "skipped"].includes(status) && <button type="button" disabled={busy} onClick={resend} className="mt-4 rounded-xl border border-brand/40 px-4 py-2 text-sm text-brand-light disabled:opacity-50">{busy ? "Sending…" : "Resend"}</button>}</div>;
}
