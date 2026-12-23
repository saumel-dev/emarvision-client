"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

export default function AdminAuditLogs() {
  const [data, setData] = useState({ entries: [], total: 0, page: 1, pages: 1, pageSize: 50 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setError("");
    setPage(targetPage);
    try {
      const response = await fetch(`/api/admin/audit-logs?page=${targetPage}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error("Could not load audit logs.");
      setData(result);
      setPage(result.page);
    } catch {
      setError("Could not load audit logs. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => load(1), 0);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-normal text-white">Audit log</h1>
          <p className="mt-1 text-sm text-white/50">Read-only record of admin actions.</p>
        </div>
        <button type="button" onClick={() => load(page)} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/70 hover:bg-white/5 disabled:opacity-50">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div role="alert" className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"><span>{error}</span><button type="button" onClick={() => load(page)} className="underline underline-offset-2">Retry</button></div>}

      {loading ? <p role="status" className="text-sm text-white/50">Loading audit logs…</p> : data.entries.length === 0 ? <p className="rounded-2xl border border-white/10 bg-[#1D1929] p-8 text-center text-white/50">No audit log entries found.</p> : (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1D1929]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/40"><th className="px-5 py-3">Time</th><th className="px-5 py-3">Admin</th><th className="px-5 py-3">Action</th><th className="px-5 py-3">Target type</th><th className="px-5 py-3">Target ID</th></tr></thead>
              <tbody className="divide-y divide-white/5">{data.entries.map((entry, index) => (
                <tr key={`${entry.time}-${entry.action}-${entry.targetId}-${index}`} className="hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-5 py-4 text-white/70">{new Date(entry.time).toLocaleString()}</td>
                  <td className="px-5 py-4 text-white">{entry.admin}</td>
                  <td className="px-5 py-4 text-white/80">{entry.action}</td>
                  <td className="px-5 py-4 text-white/60">{entry.targetType}</td>
                  <td className="px-5 py-4 font-mono text-xs text-white/60">{entry.targetId}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && data.pages > 1 && <div className="mt-4 flex items-center justify-between text-sm text-white/50"><span>Page {data.page} of {data.pages} · {data.total} entries</span><div className="flex gap-2"><button type="button" disabled={data.page <= 1} onClick={() => load(data.page - 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30">Previous</button><button type="button" disabled={data.page >= data.pages} onClick={() => load(data.page + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30">Next</button></div></div>}
    </div>
  );
}
