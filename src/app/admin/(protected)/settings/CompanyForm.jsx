"use client";

import { useEffect, useState } from "react";
import { adminUiError, adminUiException } from "@/app/lib/adminUiErrors";

const fields = [
  ["legalName", "Legal company name"], ["crNumber", "CR / Unified number"], ["vatNumber", "VAT number"],
  ["nationalAddress", "National address"], ["supportEmail", "Support email"], ["phone", "Phone"],
  ["complaintsEmail", "Complaints email"], ["privacyEmail", "Privacy contact email"],
  ["whatsapp", "WhatsApp number"], ["xUrl", "X profile URL"], ["facebookUrl", "Facebook URL"],
];

export default function CompanyForm() {
  const [data, setData] = useState(Object.fromEntries(fields.map(([key]) => [key, ""])));
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const load = async () => {
    setStatus("loading");
    setLoadFailed(false);
    setMessage("");
    try {
      const response = await fetch("/api/admin/company");
      const value = await response.json();
      if (!response.ok) throw new Error(adminUiError(response.status, value, "Could not load company details. Please try again."));
      setData(value);
      setStatus("idle");
    } catch {
      setMessage("Could not load company details. Please try again.");
      setStatus("error");
      setLoadFailed(true);
    }
  };
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);
  async function save(event) {
    event.preventDefault(); setStatus("saving"); setMessage("");
    try {
      const response = await fetch("/api/admin/company", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw adminUiException(response.status, result, "Could not save company details. Please try again.");
      setData(result); setMessage("Company details saved."); setStatus("success");
    } catch (error) { setMessage(error.safeForAdmin ? error.message : "Could not save company details. Please try again."); setStatus("error"); }
  }
  return <form onSubmit={save} className="space-y-4">
    <div className="grid gap-4 md:grid-cols-2">{fields.map(([key, label]) => <label key={key} className="block text-sm text-white/70">{label}<input value={data[key] || ""} onChange={(e) => setData({ ...data, [key]: e.target.value })} maxLength={key === "nationalAddress" ? 500 : 500} type={key.toLowerCase().includes("email") ? "email" : "text"} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-white" /></label>)}</div>
    {message && <p className={status === "error" ? "text-sm text-red-400" : "text-sm text-green-400"}>{message}</p>}
    {loadFailed && <button type="button" onClick={load} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5">আবার চেষ্টা</button>}
    <button disabled={status === "saving" || status === "loading"} className="h-11 rounded-xl bg-brand px-5 text-sm text-white disabled:opacity-50">{status === "saving" ? "Saving…" : "Save company details"}</button>
  </form>;
}
