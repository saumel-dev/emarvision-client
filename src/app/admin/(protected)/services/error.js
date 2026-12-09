"use client";

export default function ServicesError({ error, reset }) {
  return (
    <div className="p-6 lg:p-8">
      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6">
        <h1 className="font-heading text-xl text-white">Services could not be loaded</h1>
        <p className="mt-2 text-sm text-red-200/80">{error?.message || "Something went wrong while loading services."}</p>
        <button type="button" onClick={reset} className="mt-4 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:opacity-90">Try again</button>
      </div>
    </div>
  );
}
