"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminUiException } from "@/app/lib/adminUiErrors";

export default function VisibilityToggle({ id, visible }) {
  const [state, setState] = useState(visible);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const router = useRouter();

  const toggle = async () => {
    if (loading) return;
    setLoading(true);
    setFeedback("Updating visibility…");
    const next = !state;
    setState(next);
    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible: next }),
      });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not update product visibility. Please try again.");
      setFeedback(next ? "Product is visible." : "Product is hidden.");
      router.refresh();
    } catch (error) {
      setState(!next);
      setFeedback(error.safeForAdmin ? error.message : "Could not update product visibility. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1">
    <button
      onClick={toggle}
      disabled={loading}
      title={state ? "Visible — click to hide" : "Hidden — click to show"}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 disabled:opacity-50 ${
        state ? "bg-emerald-500/70" : "bg-white/15"
      }`}
    >
      <span
        className={`inline-block size-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
          state ? "translate-x-[18px]" : "translate-x-[3px]"
        }`}
      />
    </button>
    {feedback && <span role="status" className={`text-[10px] ${feedback.startsWith("Could not") || feedback.startsWith("অনুমতি") || feedback.startsWith("আবার") ? "text-red-300" : "text-emerald-300"}`}>{feedback}</span>}
    </div>
  );
}
