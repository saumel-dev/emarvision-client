"use client";

import { useState } from "react";
import { Download } from "lucide-react";

export default function ExportInquiriesButton() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  async function exportInquiries() {
    setExporting(true);
    setError("");
    try {
      const response = await fetch("/api/admin/inquiries/export", { cache: "no-store" });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(typeof result.error === "string" ? result.error : "Could not export inquiries. Please try again.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      setError(exportError.message || "Could not export inquiries. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button type="button" onClick={exportInquiries} disabled={exporting} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white disabled:opacity-50" title="Export all inquiries as CSV">
        <Download size={14} />
        {exporting ? "Exporting…" : "Export CSV"}
      </button>
      {error && <p role="alert" className="max-w-xs text-right text-xs text-red-300">{error}</p>}
    </div>
  );
}
