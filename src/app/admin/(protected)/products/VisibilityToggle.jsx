"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VisibilityToggle({ id, visible }) {
  const [state, setState] = useState(visible);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const toggle = async () => {
    if (loading) return;
    setLoading(true);
    const next = !state;
    setState(next);
    try {
      await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible: next }),
      });
      router.refresh();
    } catch {
      setState(!next);
    } finally {
      setLoading(false);
    }
  };

  return (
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
  );
}
