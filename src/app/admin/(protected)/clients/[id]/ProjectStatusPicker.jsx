"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminUiException } from "@/app/lib/adminUiErrors";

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
  const [feedback, setFeedback] = useState("");

  const handleChange = async (event) => {
    const previous = value;
    const next = event.target.value;
    setValue(next);
    setFeedback("Updating project status…");
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/projects/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not update project status. Please try again.");
      setFeedback("Project status updated.");
      router.refresh();
    } catch (error) {
      setValue(previous);
      setFeedback(error.safeForAdmin ? error.message : "Could not update project status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const colorMap = {
    pending: "text-white/50 bg-white/5 border-white/10",
    ongoing: "text-amber-300 bg-amber-500/10 border-amber-500/20",
    delivered: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
    cancelled: "text-red-300 bg-red-500/10 border-red-500/20",
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <select
        value={value}
        onChange={handleChange}
        disabled={loading}
        className={`rounded-lg border px-2 py-1 text-xs font-medium outline-none transition-colors ${colorMap[value] ?? colorMap.pending} disabled:opacity-50`}
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value} className="bg-[#1D1929] text-white">
            {option.label}
          </option>
        ))}
      </select>
      {feedback && <span role="status" className={`text-[10px] ${feedback.startsWith("Could not") || feedback.startsWith("অনুমতি") || feedback.startsWith("আবার") ? "text-red-300" : "text-emerald-300"}`}>{feedback}</span>}
    </div>
  );
}
