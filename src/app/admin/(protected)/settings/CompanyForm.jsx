"use client";

import { useEffect, useState } from "react";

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
  useEffect(() => { fetch("/api/admin/company").then(async (r) => { if (!r.ok) throw Error("Could not load company details."); return r.json(); }).then((v) => { setData(v); setStatus("idle"); }).catch((e) => { setMessage(e.message); setStatus("error"); }); }, []);
  async function save(event) {
    event.preventDefault(); setStatus("saving"); setMessage("");
    try {
      const response = await fetch("/api/admin/company", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Could not save company details.");
      setData(result); setMessage("Company details saved."); setStatus("success");
    } catch (error) { setMessage(error.message); setStatus("error"); }
  }
  return <form onSubmit={save} className="space-y-4">
    <div className="grid gap-4 md:grid-cols-2">{fields.map(([key, label]) => <label key={key} className="block text-sm text-white/70">{label}<input value={data[key] || ""} onChange={(e) => setData({ ...data, [key]: e.target.value })} maxLength={key === "nationalAddress" ? 500 : 500} type={key.toLowerCase().includes("email") ? "email" : "text"} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-white" /></label>)}</div>
    {message && <p className={status === "error" ? "text-sm text-red-400" : "text-sm text-green-400"}>{message}</p>}
    <button disabled={status === "saving" || status === "loading"} className="h-11 rounded-xl bg-brand px-5 text-sm text-white disabled:opacity-50">{status === "saving" ? "Saving…" : "Save company details"}</button>
  </form>;
}
