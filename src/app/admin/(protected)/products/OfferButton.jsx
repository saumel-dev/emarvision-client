"use client";

import { useEffect, useRef, useState } from "react";
import { Tag, X, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { adminUiException } from "@/app/lib/adminUiErrors";
import ConfirmDialog from "@/Components/admin/ConfirmDialog";

export default function OfferButton({ id, discountType = "none", discountValue = 0 }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(discountType === "none" ? "percentage" : discountType);
  const [value, setValue] = useState(discountValue > 0 ? String(discountValue) : "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const panelRef = useRef(null);
  const hasOffer = discountType !== "none" && discountValue > 0;

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const save = async (nextType, nextValue) => {
    setSaving(true);
    setFeedback("Saving offer…");
    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discountType: nextType,
          discountValue: nextType === "none" ? 0 : Number(nextValue),
        }),
      });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not update offer. Please try again.");
      setFeedback("Offer updated successfully.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      setFeedback(error.safeForAdmin ? error.message : "Could not update offer. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const removeOffer = (e) => {
    e.stopPropagation();
    setConfirmOpen(true);
  };

  const confirmRemoveOffer = () => {
    setConfirmOpen(false);
    save("none", 0);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value || Number(value) <= 0) return;
    save(type, value);
  };

  return (
    <div className="relative inline-flex flex-col items-start gap-1" ref={panelRef}>
      <ConfirmDialog
        open={confirmOpen}
        title="Remove offer?"
        message="Remove this offer? This cannot be undone."
        actionLabel="Remove"
        destructive
        pending={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmRemoveOffer}
      />
      {/* Main offer button */}
      <button
        type="button"
        disabled={saving}
        onClick={() => setOpen((v) => !v)}
        title={hasOffer ? "Edit offer" : "Set offer"}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
          hasOffer
            ? "bg-amber-500/25 text-amber-300 ring-1 ring-amber-500/40 hover:bg-amber-500/35"
            : "border border-white/10 text-white/40 hover:border-white/25 hover:text-white/70"
        }`}
      >
        <Tag size={11} />
        {hasOffer
          ? `${discountValue}${discountType === "percentage" ? "%" : " SAR"} OFF`
          : "Offer"}
      </button>

      {/* Quick remove button (only shown when offer is active) */}
      {hasOffer && (
        <button
          type="button"
          onClick={removeOffer}
          disabled={saving}
          title="Remove offer"
          className="inline-flex size-6 items-center justify-center rounded-lg text-white/30 transition-colors hover:bg-red-500/15 hover:text-red-400 disabled:opacity-40"
        >
          <Trash2 size={11} />
        </button>
      )}

      {/* Popup panel */}
      {open && (
        <div className="absolute end-0 top-full z-30 mt-2 w-64 rounded-2xl border border-white/10 bg-[#1D1929] p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-white">
              {hasOffer ? "Edit offer" : "Set offer"}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/40 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Type toggle */}
            <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
              {[
                { v: "percentage", label: "% Discount" },
                { v: "fixed", label: "SAR Off" },
              ].map(({ v, label }) => (
                <button
                  key={v}
                  type="button"
                  disabled={saving}
                  onClick={() => setType(v)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    type === v ? "bg-brand text-white" : "text-white/50 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Value input */}
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                min={1}
                max={type === "percentage" ? 100 : undefined}
                placeholder={type === "percentage" ? "e.g. 20" : "e.g. 500"}
                required
                autoFocus
                className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-white/30 focus:border-brand/60"
              />
              <span className="shrink-0 text-sm font-medium text-white/60">
                {type === "percentage" ? "%" : "SAR"}
              </span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-9 w-full rounded-xl bg-brand text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Apply offer"}
            </button>
          </form>
        </div>
      )}
      {feedback && <span role="status" className={`text-[10px] ${feedback.startsWith("Could not") || feedback.startsWith("অনুমতি") || feedback.startsWith("আবার") ? "text-red-300" : "text-emerald-300"}`}>{feedback}</span>}
    </div>
  );
}
