"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminUiException, storeAdminFlash } from "@/app/lib/adminUiErrors";

const REGIONS = [
  "Riyadh", "Jeddah", "Makkah Al-Mukarramah", "Al-Madinah Al-Munawwarah",
  "Eastern Province", "Asir", "Tabuk", "Hail", "Jizan", "Najran",
  "Al-Bahah", "Al-Jawf", "Northern Borders", "Other",
];

const STATUSES = [
  { value: "active", label: "Active" },
  { value: "vip", label: "VIP" },
  { value: "inactive", label: "Inactive" },
];

function Field({ label, children, required }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm text-white/70">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-brand/50 focus:bg-white/[0.07]";

export default function ClientForm({ initial = null }) {
  const router = useRouter();
  const isEdit = !!initial;
  const initialRegion = initial?.region ?? "";
  const initialRegionIsCustom =
    initialRegion !== "" && !REGIONS.includes(initialRegion);

  const [form, setForm] = useState({
    name: initial?.name ?? "",
    company: initial?.company ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    region: initial?.region ?? "",
    status: initial?.status ?? "active",
    notes: initial?.notes ?? "",
  });
  const [regionChoice, setRegionChoice] = useState(
    initialRegionIsCustom ? "Other" : initialRegion
  );
  const [otherRegion, setOtherRegion] = useState(
    initialRegionIsCustom ? initialRegion : ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError("Name is required."); return; }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(
        isEdit ? `/api/admin/clients/${initial._id}` : "/api/admin/clients",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            region:
              regionChoice === "Other"
                ? otherRegion.trim() || (form.region === "Other" ? "Other" : "")
                : regionChoice,
          }),
        }
      );
      if (!res.ok) {
        const d = await res.json();
        throw adminUiException(res.status, d, "Could not save client. Please try again.");
      }
      const saved = await res.json();
      storeAdminFlash(isEdit ? "Client updated successfully." : "Client created successfully.");
      router.push(`/admin/clients/${saved._id ?? initial._id}`);
      router.refresh();
    } catch (err) {
      setError(err.safeForAdmin ? err.message : "Could not save client. Please try again.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full Name" required>
          <input type="text" value={form.name} onChange={set("name")} placeholder="e.g. Abdullah Al-Rashid" className={inputCls} />
        </Field>
        <Field label="Company">
          <input type="text" value={form.company} onChange={set("company")} placeholder="e.g. Al-Rashid Group" className={inputCls} />
        </Field>
        <Field label="Email">
          <input type="email" value={form.email} onChange={set("email")} placeholder="client@example.com" className={inputCls} />
        </Field>
        <Field label="Phone">
          <input type="tel" value={form.phone} onChange={set("phone")} placeholder="+966 5X XXX XXXX" className={inputCls} />
        </Field>
        <Field label="Region">
          <select
            value={regionChoice}
            onChange={(event) => setRegionChoice(event.target.value)}
            className={inputCls}
          >
            <option value="" className="bg-[#1D1929] text-white">Select region…</option>
            {REGIONS.map((r) => (
              <option key={r} value={r} className="bg-[#1D1929] text-white">{r}</option>
            ))}
          </select>
          {regionChoice === "Other" && (
            <input
              type="text"
              value={otherRegion}
              onChange={(event) => setOtherRegion(event.target.value)}
              placeholder="Type region name"
              aria-label="Other region name"
              className={`${inputCls} mt-2`}
            />
          )}
        </Field>
        <Field label="Status">
          <select value={form.status} onChange={set("status")} className={inputCls}>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value} className="bg-[#1D1929] text-white">{s.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Notes">
        <textarea
          value={form.notes}
          onChange={set("notes")}
          placeholder="Internal notes about this client…"
          rows={3}
          className={`${inputCls} resize-none`}
        />
      </Field>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-brand px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving…" : isEdit ? "Save changes" : "Add client"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-white/10 px-5 py-2.5 text-sm text-white/60 transition-colors hover:text-white"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
