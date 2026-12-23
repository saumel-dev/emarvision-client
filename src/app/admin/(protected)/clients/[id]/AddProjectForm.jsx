"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminUiException } from "@/app/lib/adminUiErrors";
import { Plus, X } from "lucide-react";
import { categories } from "@/data/products";
import enMessages from "../../../../../../messages/en.json";

const catOptions = categories.map((c) => ({
  value: c.slug,
  label: enMessages.Services.items[c.key].title,
}));

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-brand/50 focus:bg-white/[0.07]";

export default function AddProjectForm({ clientId }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState({
    title: "", serviceType: "", status: "pending",
    startDate: "", dueDate: "", value: "", description: "",
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError("Title is required."); return; }
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/clients/${clientId}/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw adminUiException(res.status, await res.json(), "Could not save project. Please try again.");
      setForm({ title: "", serviceType: "", status: "pending", startDate: "", dueDate: "", value: "", description: "" });
      setOpen(false);
      setFeedback("Project added successfully.");
      router.refresh();
    } catch (err) {
      setError(err.safeForAdmin ? err.message : "Could not save project. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return <div className="space-y-2">{feedback && <p role="status" className="text-sm text-emerald-300">{feedback}</p>}
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-brand/20 border border-brand/30 px-4 py-2.5 text-sm font-medium text-brand-light transition-colors hover:bg-brand/30"
      >
        <Plus size={15} />
        Add project
      </button></div>;
  }

  return (
    <div className="rounded-2xl border border-brand/20 bg-[#1D1929] p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-medium text-white">New project</h3>
        <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white">
          <X size={16} />
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-white/50">Title *</label>
            <input type="text" value={form.title} onChange={set("title")} placeholder="e.g. Website Redesign" className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/50">Service type</label>
            <select value={form.serviceType} onChange={set("serviceType")} className={inputCls}>
              <option value="" className="bg-[#1D1929] text-white">Select…</option>
              {catOptions.map((o) => <option key={o.value} value={o.value} className="bg-[#1D1929] text-white">{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/50">Status</label>
            <select value={form.status} onChange={set("status")} className={inputCls}>
              <option value="pending" className="bg-[#1D1929] text-white">Pending</option>
              <option value="ongoing" className="bg-[#1D1929] text-white">Ongoing</option>
              <option value="delivered" className="bg-[#1D1929] text-white">Delivered</option>
              <option value="cancelled" className="bg-[#1D1929] text-white">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/50">Value (SAR)</label>
            <input type="number" value={form.value} onChange={set("value")} placeholder="0" min="0" className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/50">Start date</label>
            <input type="date" value={form.startDate} onChange={set("startDate")} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/50">Due date</label>
            <input type="date" value={form.dueDate} onChange={set("dueDate")} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-white/50">Description</label>
          <textarea value={form.description} onChange={set("description")} rows={2} placeholder="Brief project scope…" className={`${inputCls} resize-none`} />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="rounded-xl bg-brand px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
            {saving ? "Adding…" : "Add project"}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/50 hover:text-white">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
