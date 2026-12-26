"use client";

import { useEffect, useRef } from "react";

export default function ConfirmDialog({ open, title, message, cancelLabel = "Cancel", actionLabel, destructive = false, pending = false, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const handleKey = (event) => {
      if (event.key === "Escape" && !pending) onCancel();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, pending, onCancel]);
  if (!open) return null;
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) onCancel(); }}>
    <section role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-5 text-slate-900 shadow-2xl dark:border-white/10 dark:bg-[#1D1929] dark:text-white sm:p-6">
      <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
      <p id="confirm-message" className="mt-2 text-sm text-slate-600 dark:text-white/70">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button ref={cancelRef} type="button" disabled={pending} onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10">{cancelLabel}</button>
        <button type="button" disabled={pending} onClick={onConfirm} className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${destructive ? "bg-red-600 hover:bg-red-700" : "bg-brand hover:opacity-90"}`}>{pending ? "Working…" : actionLabel}</button>
      </div>
    </section>
  </div>;
}
