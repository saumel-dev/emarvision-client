"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const options = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "closed", label: "Closed" },
];

export default function InquiryStatusPicker({ id, current }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleChange = async (e) => {
    const status = e.target.value;
    if (status === current) return;
    setLoading(true);
    await fetch(`/api/admin/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    router.refresh();
    setLoading(false);
  };

  return (
    <select
      defaultValue={current}
      onChange={handleChange}
      disabled={loading}
      className="cursor-pointer rounded-lg border border-white/10 bg-[#241A38] px-2 py-1 text-xs text-white/60 focus:outline-none focus:border-brand/40 disabled:opacity-50"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-[#1D1929] text-white">
          {o.label}
        </option>
      ))}
    </select>
  );
}
