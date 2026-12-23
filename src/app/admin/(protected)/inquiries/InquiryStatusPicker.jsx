"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminUiException } from "@/app/lib/adminUiErrors";

const options = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "closed", label: "Closed" },
];

export default function InquiryStatusPicker({ id, current }) {
  const router = useRouter();
  const [value, setValue] = useState(current);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleChange = async (event) => {
    const previous = value;
    const status = event.target.value;
    if (status === previous) return;
    setValue(status);
    setFeedback("Updating inquiry status…");
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw adminUiException(response.status, await response.json(), "Could not update inquiry status. Please try again.");
      setFeedback("Inquiry status updated.");
      router.refresh();
    } catch (error) {
      setValue(previous);
      setFeedback(error.safeForAdmin ? error.message : "Could not update inquiry status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <select
        value={value}
        onChange={handleChange}
        disabled={loading}
        className="cursor-pointer rounded-lg border border-white/10 bg-[#241A38] px-2 py-1 text-xs text-white/60 focus:outline-none focus:border-brand/40 disabled:opacity-50"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-[#1D1929] text-white">
            {option.label}
          </option>
        ))}
      </select>
      {feedback && <span role="status" className={`text-[10px] ${feedback.startsWith("Could not") || feedback.startsWith("অনুমতি") || feedback.startsWith("আবার") ? "text-red-300" : "text-emerald-300"}`}>{feedback}</span>}
    </div>
  );
}
