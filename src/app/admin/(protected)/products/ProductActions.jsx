"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { adminUiException } from "@/app/lib/adminUiErrors";
import ConfirmDialog from "@/Components/admin/ConfirmDialog";

export default function ProductActions({ id, fallbackHref = "" }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleDelete = async () => {
    setConfirmOpen(false);
    setDeleting(true);
    setFeedback("");
    try {
      const response = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not delete product. Please try again.");
      if (fallbackHref) router.replace(fallbackHref, { scroll: false });
      else router.refresh();
    } catch (error) {
      setFeedback(error.safeForAdmin ? error.message : "Could not delete product. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <ConfirmDialog
        open={confirmOpen}
        title="Delete product?"
        message="Delete this product? This cannot be undone."
        actionLabel="Delete"
        destructive
        pending={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
      {feedback && <span role="status" className="text-[10px] text-red-300">{feedback}</span>}
      <Link
        href={`/admin/products/${id}/edit`}
        className="inline-flex size-8 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-white/5 hover:text-white"
        title="Edit"
      >
        <Pencil size={14} />
      </Link>
      <button
        onClick={() => setConfirmOpen(true)}
        disabled={deleting}
        className="inline-flex size-8 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
        title="Delete"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
