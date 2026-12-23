"use client";

import { useState } from "react";
import { adminUiException } from "@/app/lib/adminUiErrors";

export default function ApplicationEmailStatus({ id, status, reason, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resend = async () => { setBusy(true); setError(""); try { const response = await fetch(`/api/admin/applications/${id}/email`, { method: "POST" }); const value = await response.json(); if (!response.ok) throw adminUiException(response.status, value, "Could not resend the application email. Please try again."); onDone(); } catch (e) { setError(e.safeForAdmin ? e.message : "Could not resend the application email. Please try again."); } finally { setBusy(false); } };
  return <section className="rounded-2xl border border-white/10 bg-[#1D1929] p-5"><h2 className="mb-4 text-sm font-medium uppercase text-white/50">Email</h2><p className="text-sm text-white">{status || "pending"}</p>{status === "failed" && <p className="mt-1 text-xs text-red-300">The email could not be sent.</p>}{["failed", "skipped"].includes(status) && <button disabled={busy} onClick={resend} className="mt-4 w-full rounded-xl border border-brand/40 px-4 py-2.5 text-sm text-brand-light disabled:opacity-50">Resend email</button>}{error && <p className="mt-2 text-xs text-red-300">{error}</p>}</section>;
}
