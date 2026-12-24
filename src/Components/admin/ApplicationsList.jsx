"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminUiException } from "@/app/lib/adminUiErrors";
import { PAYMENT_STATUSES } from "@/app/lib/paymentState";

export default function ApplicationsList() {
  const [data, setData] = useState({ applications: [], services: [], stages: [], total: 0, pages: 1, page: 1 });
  const [filters, setFilters] = useState({ q: "", service: "", stage: "", payment: "", page: 1 });
  const [loadError, setLoadError] = useState(null);
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const filterKey = JSON.stringify(filters);
  const busy = data._key !== filterKey;
  const error = loadError?.key === filterKey ? loadError.message : "";

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    fetch(`/api/admin/applications?${params}`)
      .then(async (response) => {
        const value = await response.json();
        if (!response.ok) throw adminUiException(response.status, value, "Could not load applications. Please try again.");
        return value;
      })
      .then((value) => { if (active) setData({ ...value, _key: filterKey }); })
      .catch((fetchError) => {
        if (active) setLoadError({ key: filterKey, message: fetchError.safeForAdmin ? fetchError.message : "Could not load applications. Please try again." });
      });
    return () => { active = false; };
  }, [filters, filterKey, reloadToken]);

  const set = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  const money = (amount, currency) => `${Number(amount || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency || ""}`;
  const exportApplications = async () => {
    setExportError("");
    setExporting(true);
    const params = new URLSearchParams(Object.entries(filters).filter(([key, value]) => key !== "page" && value));
    try {
      const response = await fetch(`/api/admin/applications/export?${params}`);
      if (!response.ok) {
        const value = await response.json().catch(() => ({}));
        throw new Error(typeof value.error === "string" ? value.error : "Could not export applications. Please try again.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `applications-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (fetchError) {
      setExportError(fetchError.message || "Could not export applications. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl text-white">Applications</h1>
          <p className="mt-1 text-sm text-white/50">{data.total} applications · newest first</p>
        </div>
        <button type="button" onClick={exportApplications} disabled={exporting} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50">{exporting ? "Exporting…" : "Export CSV"}</button>
      </div>
      {exportError && <div role="alert" className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{exportError}</div>}
      <div className="mb-5 grid gap-3 rounded-2xl border border-white/10 bg-[#1D1929] p-4 sm:grid-cols-2 xl:grid-cols-5">
        <input value={filters.q} onChange={(event) => set("q", event.target.value)} maxLength={100} placeholder="Tracking code, name, phone, email" className="h-10 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-white/35" />
        <select value={filters.service} onChange={(event) => set("service", event.target.value)} className="h-10 rounded-xl border border-white/10 bg-[#1D1929] px-3 text-sm text-white"><option value="">All services</option>{data.services.map((service) => <option key={service.productId} value={service.productId}>{service.titleEn}</option>)}</select>
        <select value={filters.stage} onChange={(event) => set("stage", event.target.value)} className="h-10 rounded-xl border border-white/10 bg-[#1D1929] px-3 text-sm text-white"><option value="">All stages</option>{data.stages.map((stage) => <option key={stage.key} value={stage.key}>{stage.name}</option>)}</select>
        <select value={filters.payment} onChange={(event) => set("payment", event.target.value)} className="h-10 rounded-xl border border-white/10 bg-[#1D1929] px-3 text-sm text-white"><option value="">All payment statuses</option>{PAYMENT_STATUSES.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select>
        <button type="button" onClick={() => setFilters({ q: "", service: "", stage: "", payment: "", page: 1 })} className="rounded-xl border border-white/10 px-3 text-sm text-white/70 hover:bg-white/5">Clear filters</button>
      </div>
      {error && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-300"><span>{error}</span><button type="button" onClick={() => setReloadToken((token) => token + 1)} className="rounded-lg border border-red-400/30 px-3 py-1.5 hover:bg-red-500/10">আবার চেষ্টা</button></div>}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#1D1929]">
        {busy ? <p role="status" className="p-10 text-center text-sm text-white/50">Loading applications…</p> : data.applications.length === 0 ? <p className="p-12 text-center text-sm text-white/50">No applications found.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/10 text-left text-xs uppercase text-white/40">{["Tracking code", "Applicant", "Service", "Stage", "Payment", "Created", ""].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">{data.applications.map((application) => <tr key={application._id} className="text-white/75"><td className="px-4 py-3 font-mono text-xs">{application.trackingCode}</td><td className="px-4 py-3">{application.applicant.name}<p className="text-xs text-white/40">{application.applicant.email || application.applicant.phone}</p></td><td className="px-4 py-3">{application.service.name}</td><td className="px-4 py-3">{application.stage}</td><td className="px-4 py-3"><span className="capitalize">{application.payment.status.replaceAll("_", " ")}</span><p className="text-xs text-white/40">{money(application.payment.amount, application.service.pricing.currency)}</p></td><td className="px-4 py-3 text-xs text-white/50">{new Date(application.createdAt).toLocaleString("en-US")}</td><td className="px-4 py-3 text-right"><Link href={`/admin/applications/${application._id}`} className="text-brand-light hover:underline">View</Link></td></tr>)}</tbody>
          </table>
        )}
      </div>
      {!busy && data.pages > 1 && <div className="mt-4 flex items-center justify-between text-sm text-white/50"><span>Page {data.page} of {data.pages}</span><div className="flex gap-2"><button disabled={filters.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30">Previous</button><button disabled={filters.page >= data.pages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-30">Next</button></div></div>}
    </div>
  );
}
