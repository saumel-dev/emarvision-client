"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";

export default function InquiryDeleteButton({ id }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Delete this inquiry? This cannot be undone.")) return;
    setLoading(true);
    await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
    router.push("/admin/inquiries");
    router.refresh();
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="inline-flex h-9 items-center gap-2 rounded-xl border border-red-500/20 px-4 text-sm text-red-400/70 transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
    >
      <Trash2 size={14} />
      {loading ? "Deleting…" : "Delete"}
    </button>
  );
}
