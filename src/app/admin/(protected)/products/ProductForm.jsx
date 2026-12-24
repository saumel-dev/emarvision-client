"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { adminUiError, adminUiException, storeAdminFlash } from "@/app/lib/adminUiErrors";
import Image from "next/image";
import { canTransformCloudinaryImage, cloudinaryImageLoader } from "@/app/lib/cloudinaryImageLoader";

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
const initialCategories = categoryOptions.map(({ value, label }) => ({ slug: value, name: label }));

const LANGS = [
  { code: "en", label: "English" },
  { code: "ar", label: "Arabic (عربي)" },
  { code: "bn", label: "Bengali (বাংলা)" },
  { code: "hi", label: "Hindi (हिंदी)" },
  { code: "id", label: "Indonesian" },
];

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white placeholder:text-white/30 focus:border-brand/60 focus:ring-1 focus:ring-brand/40 transition-colors";

const labelClass = "mb-2 block text-sm text-white/70 uppercase tracking-wide";

export default function ProductForm({ initial = {}, mode = "create", productId: pid }) {
  const router = useRouter();
  const fileRef = useRef(null);

  const [activeLang, setActiveLang] = useState("en");
  const [form, setForm] = useState({
    productId: initial.productId ?? "",
    itemType: initial.itemType ?? "product",
    category: initial.category ?? "apps",
    price: initial.price ?? "",
    oldPrice: initial.oldPrice ?? "",
    visible: initial.visible !== false,
    coverImage: initial.coverImage ?? "",
    discountType: initial.discountType ?? "none",
    discountValue: initial.discountValue ?? "",
    titleEn: initial.titleEn ?? "",
    titleAr: initial.titleAr ?? "",
    titleBn: initial.titleBn ?? "",
    titleHi: initial.titleHi ?? "",
    titleId: initial.titleId ?? "",
    descriptionEn: initial.descriptionEn ?? "",
    descriptionAr: initial.descriptionAr ?? "",
    descriptionBn: initial.descriptionBn ?? "",
    descriptionHi: initial.descriptionHi ?? "",
    descriptionId: initial.descriptionId ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [categories, setCategories] = useState(initialCategories);
  const [newCategory, setNewCategory] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/categories?type=${form.itemType}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : [])
      .then((saved) => setCategories([...initialCategories, ...saved.filter((item) => !initialCategories.some((base) => base.slug === item.slug))]))
      .catch(() => setCategories(initialCategories));
  }, [form.itemType]);

  const addCategory = async () => {
    setAddingCategory(true);
    setError("");
    setFeedback("");
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategory, itemType: form.itemType }),
      });
      const result = await response.json();
      if (!response.ok) throw adminUiException(response.status, result, "Could not add category. Please try again.");
      setCategories((items) => [...items.filter((item) => item.slug !== result.slug), result]);
      setForm((current) => ({ ...current, category: result.slug }));
      setNewCategory("");
      setFeedback("Category added successfully.");
    } catch (err) {
      setError(err.safeForAdmin ? err.message : "Could not add category. Please try again.");
    } finally {
      setAddingCategory(false);
    }
  };


  const set = (key) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: val }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        setForm((f) => ({ ...f, coverImage: data.url }));
      } else {
        const data = await res.json();
        setError(adminUiError(res.status, data, "Image upload failed. Please try again."));
      }
    } catch {
      setError("Image upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setFeedback("");

    const payload = {
      ...form,
      price: Number(form.price),
      oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
      discountValue: form.discountType !== "none" && form.discountValue ? Number(form.discountValue) : 0,
    };
    if (mode === "edit" && form.itemType === "service") delete payload.price;

    const url = mode === "edit" ? `/api/admin/products/${pid}` : "/api/admin/products";
    const method = mode === "edit" ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        storeAdminFlash(mode === "edit" ? "Product updated successfully." : "Product created successfully.");
        router.push(`/admin/products?type=${form.itemType}`);
        router.refresh();
      } else {
        const data = await res.json();
        setError(adminUiError(res.status, data, "Could not save product. Please try again."));
        setSaving(false);
      }
    } catch {
      setError("Could not save product. Please try again.");
      setSaving(false);
    }
  };

  const titleKey = `title${activeLang.charAt(0).toUpperCase() + activeLang.slice(1)}`;
  const descKey = `description${activeLang.charAt(0).toUpperCase() + activeLang.slice(1)}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Product ID (create only) */}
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

      {/* Cover image */}
      <div>
        <label className={labelClass}>Cover Image</label>
        <div className="flex items-center gap-4">
          {form.coverImage ? (
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-white/10">
              <Image
                src={form.coverImage}
                loader={canTransformCloudinaryImage(form.coverImage) ? cloudinaryImageLoader : undefined}
                alt="Cover"
                fill
                className="object-cover"
                unoptimized={!canTransformCloudinaryImage(form.coverImage)}
              />
            </div>
          ) : (
            <div className="flex size-20 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-xs text-white/30">
              No image
            </div>
          )}
          <div className="flex-1 space-y-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 text-sm text-white/70 transition-colors hover:border-white/20 hover:text-white disabled:opacity-50"
            >
              {uploading ? "Uploading…" : "Upload image"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleImageUpload}
            />
            <input
              type="text"
              value={form.coverImage}
              onChange={set("coverImage")}
              placeholder="Or paste image URL…"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Language tabs */}
      <div>
        <div className="mb-3 flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setActiveLang(l.code)}
              className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                activeLang === l.code
                  ? "bg-brand text-white"
                  : "text-white/50 hover:text-white"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <div>
            <label className={labelClass}>
              Title ({LANGS.find((l) => l.code === activeLang)?.label})
              {activeLang === "en" && <span className="ml-1 text-red-400">*</span>}
            </label>
            <input
              value={form[titleKey]}
              onChange={set(titleKey)}
              required={activeLang === "en"}
              placeholder={activeLang === "ar" ? "العنوان بالعربية" : "Product title"}
              dir={activeLang === "ar" ? "rtl" : "ltr"}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              Description ({LANGS.find((l) => l.code === activeLang)?.label})
            </label>
            <textarea
              value={form[descKey]}
              onChange={set(descKey)}
              rows={3}
              placeholder={activeLang === "ar" ? "وصف مختصر…" : "Short description…"}
              dir={activeLang === "ar" ? "rtl" : "ltr"}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-brand/60 focus:ring-1 focus:ring-brand/40 transition-colors resize-none"
            />
          </div>
        </div>
      </div>

      {/* Item type */}
      <div>
        <label htmlFor="itemType" className={labelClass}>Item type</label>
        <select
          id="itemType"
          value={form.itemType}
          onChange={set("itemType")}
          className={`${inputClass} cursor-pointer`}
        >
          <option value="product" className="bg-[#1D1929] text-white">Product</option>
          <option value="service" className="bg-[#1D1929] text-white">Service</option>
        </select>
      </div>

      {/* Category */}
      <div>
        <label htmlFor="category" className={labelClass}>Category</label>
        <select
          id="category"
          value={form.category}
          onChange={set("category")}
          className={`${inputClass} cursor-pointer`}
        >
          {categories.map((opt) => (
            <option key={opt.slug} value={opt.slug} className="bg-[#1D1929] text-white">
              {opt.name}
            </option>
          ))}
        </select>
        <div className="mt-2 flex gap-2">
          <input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} maxLength={60} placeholder={`New ${form.itemType} category`} className={inputClass} />
          <button type="button" onClick={addCategory} disabled={!newCategory.trim() || addingCategory} className="shrink-0 rounded-xl border border-white/10 px-4 text-sm text-white/80 hover:bg-white/10 disabled:opacity-40">
            {addingCategory ? "Adding…" : "Add category"}
          </button>
        </div>
      </div>

      {/* Price */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="price" className={labelClass}>{mode === "edit" && form.itemType === "service" ? "Website price (SAR)" : "Price (SAR)"}</label>
          <input
            id="price"
            type="number"
            value={form.price}
            onChange={set("price")}
            required={!(mode === "edit" && form.itemType === "service")}
            readOnly={mode === "edit" && form.itemType === "service"}
            min={0}
            placeholder="2050"
            className={`${inputClass} ${mode === "edit" && form.itemType === "service" ? "cursor-not-allowed opacity-60" : ""}`}
          />
          {mode === "edit" && form.itemType === "service" && <p className="mt-1 text-xs text-white/40">Manage service pricing from the Services section.</p>}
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

      {/* Discount / Offer */}
      <div>
        <label className={labelClass}>Offer / Discount</label>
        <div className="flex rounded-xl border border-white/10 bg-white/5 p-1 mb-3">
          {[
            { v: "none", label: "No offer" },
            { v: "percentage", label: "% Discount" },
            { v: "fixed", label: "SAR Off" },
          ].map(({ v, label }) => (
            <button
              key={v}
              type="button"
              onClick={() => setForm((f) => ({ ...f, discountType: v, discountValue: "" }))}
              className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                form.discountType === v ? "bg-brand text-white" : "text-white/50 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {form.discountType !== "none" && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={form.discountValue}
              onChange={set("discountValue")}
              min={1}
              max={form.discountType === "percentage" ? 100 : undefined}
              placeholder={form.discountType === "percentage" ? "e.g. 20" : "e.g. 500"}
              className={inputClass}
            />
            <span className="shrink-0 text-sm text-white/50">
              {form.discountType === "percentage" ? "%" : "SAR"}
            </span>
          </div>
        )}
      </div>

      {/* Visible */}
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
      {feedback && <p role="status" className="text-sm text-emerald-300">{feedback}</p>}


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
