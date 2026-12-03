"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "ongoing", label: "Ongoing" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function ProjectStatusPicker({ id, current }) {
  const router = useRouter();
  const [value, setValue] = useState(current);
  const [loading, setLoading] = useState(false);

  const handleChange = async (e) => {
    const next = e.target.value;
    setValue(next);
    setLoading(true);
    await fetch(`/api/admin/projects/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setLoading(false);
    router.refresh();
  };

  const colorMap = {
    pending: "text-white/50 bg-white/5 border-white/10",
    ongoing: "text-amber-300 bg-amber-500/10 border-amber-500/20",
    delivered: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
    cancelled: "text-red-300 bg-red-500/10 border-red-500/20",
  };

  return (
    <select
      value={value}
      onChange={handleChange}
      disabled={loading}
      className={`rounded-lg border px-2 py-1 text-xs font-medium outline-none transition-colors ${colorMap[value] ?? colorMap.pending} disabled:opacity-50`}
    >
      {OPTIONS.map((o) => (
        <option key={o.value} value={o.value} className="bg-[#1D1929] text-white">
          {o.label}
        </option>
      ))}
    </select>
  );
}
