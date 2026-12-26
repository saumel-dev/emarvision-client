"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";
import { adminUiException } from "@/app/lib/adminUiErrors";
import ConfirmDialog from "@/Components/admin/ConfirmDialog";

function productIdFromFilename(filename) {
  const match = filename.match(/^(?:product[-_\s]*)?(\d{1,2})(?=$|[-_.\s])/i);
  return match ? match[1].padStart(2, "0") : "";
}

export default function BulkCoverUpload({ products }) {
  const inputRef = useRef(null);
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const selectFiles = (event) => {
    const files = Array.from(event.target.files ?? []);
    setItems(
      files.map((file) => ({
        file,
        productId: productIdFromFilename(file.name),
        status: "Ready",
      }))
    );
    setMessage("");
    setError("");
    event.target.value = "";
  };

  const updateItem = (index, changes) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item
      )
    );
  };

  const uploadAll = async (confirmedOverwrite = false) => {
    setError("");
    setMessage("");

    if (!items.length) {
      setError("Choose one or more image files first.");
      return;
    }

    const missingMapping = items.some((item) => !item.productId);
    const duplicateIds = items
      .map((item) => item.productId)
      .filter((id, index, ids) => id && ids.indexOf(id) !== index);
    if (missingMapping || duplicateIds.length) {
      setError(
        missingMapping
          ? "Choose a product for every file, or start each filename with its product ID (for example, 01-cover.jpg)."
          : `More than one file is assigned to product ${duplicateIds[0]}.`
      );
      return;
    }

    const overwrites = items.filter(
      (item) => products.find((product) => product.productId === item.productId)?.coverImage
    );
    if (overwrites.length && !confirmedOverwrite) {
      setConfirmOpen(true);
      return;
    }

    setBusy(true);
    setItems((current) => current.map((item) => ({ ...item, status: "Waiting" })));

    const uploaded = [];
    let nextIndex = 0;
    const worker = async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++;
        const item = items[index];
        updateItem(index, { status: "Uploading", error: "" });

        try {
          const formData = new FormData();
          formData.append("file", item.file);
          const response = await fetch("/api/admin/upload", {
            method: "POST",
            body: formData,
          });
          const result = await response.json();
          if (!response.ok) throw adminUiException(response.status, result, "Upload failed. Please try again.");

          uploaded.push({ productId: item.productId, url: result.url });
          updateItem(index, { status: "Uploaded" });
        } catch (uploadError) {
          updateItem(index, {
            status: "Failed",
            error: uploadError.safeForAdmin ? uploadError.message : "Upload failed. Please try again.",
          });
        }
      }
    };

    try {
      await Promise.all(
        Array.from({ length: Math.min(3, items.length) }, () => worker())
      );

      if (!uploaded.length) {
        setError("No images uploaded. Check the failed files and try again.");
        return;
      }

      const response = await fetch("/api/admin/products/bulk-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: uploaded }),
      });
      const result = await response.json();
      if (!response.ok) throw adminUiException(response.status, result, "Could not save product images. Please try again.");

      setMessage(`${result.updated} product cover(s) uploaded successfully.`);
      router.refresh();
    } catch (saveError) {
      setError(saveError.safeForAdmin ? saveError.message : "Could not save product images. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-6 rounded-2xl border border-white/10 bg-[#1D1929] p-5">
      <ConfirmDialog
        open={confirmOpen}
        title="Replace existing product images?"
        message={`${items.filter((item) => products.find((product) => product.productId === item.productId)?.coverImage).length} selected product image(s) already exist and will be replaced. Continue?`}
        actionLabel="Continue"
        pending={busy}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => { setConfirmOpen(false); uploadAll(true); }}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-white">Bulk upload cover images</h2>
          <p className="mt-1 text-xs text-white/50">
            Select multiple images. A filename like 01-cover.jpg is matched to product 01.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5 disabled:opacity-50"
          >
            <ImagePlus size={16} />
            Choose images
          </button>
          <button
            type="button"
            onClick={uploadAll}
            disabled={busy || !items.length}
            className="rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Uploading…" : "Upload all"}
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={selectFiles}
      />

      {items.length > 0 && (
        <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
          {items.map((item, index) => (
            <div
              key={`${item.file.name}-${index}`}
              className="flex flex-wrap items-center gap-3 rounded-lg bg-white/[0.03] px-3 py-2"
            >
              <span className="min-w-0 flex-1 truncate text-xs text-white/70">
                {item.file.name}
              </span>
              <select
                value={item.productId}
                disabled={busy}
                onChange={(event) => updateItem(index, { productId: event.target.value })}
                aria-label={`Product for ${item.file.name}`}
                className="max-w-full rounded-lg border border-white/10 bg-[#1D1929] px-2 py-1 text-xs text-white"
              >
                <option value="" className="bg-[#1D1929] text-white">Select product</option>
                {products.map((product) => (
                  <option key={product.productId} value={product.productId} className="bg-[#1D1929] text-white">
                    {product.productId} — {product.titleEn}
                  </option>
                ))}
              </select>
              <span className="w-20 text-right text-xs text-white/40">
                {item.error || item.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {message && <p className="mt-3 text-sm text-emerald-300">{message}</p>}
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
    </section>
  );
}
