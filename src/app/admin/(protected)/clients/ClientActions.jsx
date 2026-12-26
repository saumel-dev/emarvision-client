"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { adminUiException } from "@/app/lib/adminUiErrors";
import ConfirmDialog from "@/Components/admin/ConfirmDialog";

export default function ClientActions({ id, fallbackHref = "" }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleDelete = async () => {
    setConfirmOpen(false);
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/clients/${id}`, { method: "DELETE" });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not delete client. Please try again.");
      if (fallbackHref) router.replace(fallbackHref, { scroll: false });
      else router.refresh();
    } catch (deleteError) {
      setError(deleteError.safeForAdmin ? deleteError.message : "Could not delete client. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <ConfirmDialog
        open={confirmOpen}
        title="Delete client?"
        message="Delete this client and all their projects? This cannot be undone."
        actionLabel="Delete"
        destructive
        pending={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
      {error && <span role="alert" className="text-[10px] text-red-300">{error}</span>}
      <Link
        href={`/admin/clients/${id}/edit`}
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
