"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { adminUiException, storeAdminFlash } from "@/app/lib/adminUiErrors";
import ConfirmDialog from "@/Components/admin/ConfirmDialog";

export default function InquiryDeleteButton({ id }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleDelete = async () => {
    setConfirmOpen(false);
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not delete inquiry. Please try again.");
      storeAdminFlash("Inquiry deleted successfully.");
      router.push("/admin/inquiries");
      router.refresh();
    } catch (deleteError) {
      setError(deleteError.safeForAdmin ? deleteError.message : "Could not delete inquiry. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
    <ConfirmDialog
      open={confirmOpen}
      title="Delete inquiry?"
      message="Delete this inquiry? This cannot be undone."
      actionLabel="Delete"
      destructive
      pending={loading}
      onCancel={() => setConfirmOpen(false)}
      onConfirm={handleDelete}
    />
    {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
    <button
      onClick={() => setConfirmOpen(true)}
      disabled={loading}
      className="inline-flex h-9 items-center gap-2 rounded-xl border border-red-500/20 px-4 text-sm text-red-400/70 transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
    >
      <Trash2 size={14} />
      {loading ? "Deleting…" : "Delete"}
    </button>
    </div>
  );
}
