"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { adminUiException } from "@/app/lib/adminUiErrors";

export default function ProjectDeleteButton({ id }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not delete project. Please try again.");
      router.refresh();
    } catch (deleteError) {
      setError(deleteError.safeForAdmin ? deleteError.message : "Could not delete project. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
    {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
    <button
      onClick={handleDelete}
      disabled={loading}
      className="inline-flex size-7 items-center justify-center rounded-lg text-white/30 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
      title="Delete project"
    >
      <Trash2 size={13} />
    </button>
    </div>
  );
}
