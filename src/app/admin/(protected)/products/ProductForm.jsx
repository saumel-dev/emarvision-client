"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const categoryOptions = [
  { value: "apps", label: "Web, Mobile & Desktop Apps" },
  { value: "ecommerce", label: "E-commerce & Retail" },
  { value: "fintech", label: "Fintech & Payments" },
  { value: "business", label: "Business & Team Software" },
  { value: "datacenter", label: "Data Center & Hosting" },
  { value: "it", label: "IT Services & Consulting" },
  { value: "media", label: "Media & Marketing" },
  { value: "security", label: "Cybersecurity" },
  { value: "integrations", label: "Integrations & Compliance" },
];

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/30 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40 transition-colors";

const labelClass = "mb-2 block text-sm text-white/70 uppercase tracking-wide";

export default function ProductForm({ initial = {}, mode = "create", productId: pid }) {
  const router = useRouter();
  const [form, setForm] = useState({
    productId: initial.productId ?? "",
    titleEn: initial.titleEn ?? "",
    descriptionEn: initial.descriptionEn ?? "",
    category: initial.category ?? "apps",
    price: initial.price ?? "",
    oldPrice: initial.oldPrice ?? "",
    visible: initial.visible !== false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => {
    const val =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      ...form,
      price: Number(form.price),
      oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
    };

    const url =
      mode === "edit"
        ? `/api/admin/products/${pid}`
        : "/api/admin/products";
    const method = mode === "edit" ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      router.push("/admin/products");
      router.refresh();
    } else {
      const data = await res.json();
      setError(data.error ?? "Failed to save product");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {mode === "create" && (
        <div>
          <label htmlFor="productId" className={labelClass}>Product ID</label>
          <input
            id="productId"
            value={form.productId}
            onChange={set("productId")}
            required
            placeholder="e.g. 89"
            className={inputClass}
          />
          <p className="mt-1 text-xs text-white/30">Must be unique. Existing IDs: 01–88.</p>
        </div>
      )}

      <div>
        <label htmlFor="titleEn" className={labelClass}>Title (English)</label>
        <input
          id="titleEn"
          value={form.titleEn}
          onChange={set("titleEn")}
          required
          placeholder="Product title"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="descriptionEn" className={labelClass}>Description (English)</label>
        <textarea
          id="descriptionEn"
          value={form.descriptionEn}
          onChange={set("descriptionEn")}
          rows={3}
          placeholder="Short description…"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40 transition-colors resize-none"
        />
      </div>

      <div>
        <label htmlFor="category" className={labelClass}>Category</label>
        <select
          id="category"
          value={form.category}
          onChange={set("category")}
          className={`${inputClass} cursor-pointer`}
        >
          {categoryOptions.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#1D1929]">
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="price" className={labelClass}>Price (SAR)</label>
          <input
            id="price"
            type="number"
            value={form.price}
            onChange={set("price")}
            required
            min={0}
            placeholder="2050"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="oldPrice" className={labelClass}>Old price (SAR, optional)</label>
          <input
            id="oldPrice"
            type="number"
            value={form.oldPrice}
            onChange={set("oldPrice")}
            min={0}
            placeholder="—"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          id="visible"
          type="checkbox"
          checked={form.visible}
          onChange={set("visible")}
          className="size-4 cursor-pointer rounded accent-brand"
        />
        <label htmlFor="visible" className="text-sm text-white/70 cursor-pointer">
          Visible on public site
        </label>
      </div>

      {error && (
        <p className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="h-11 rounded-xl bg-brand px-6 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving…" : mode === "edit" ? "Save changes" : "Create product"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="h-11 rounded-xl border border-white/10 px-6 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
