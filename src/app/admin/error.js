"use client";

export default function AdminRouteError({ retry }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090710] px-6 text-white">
      <div className="max-w-md rounded-2xl border border-red-500/20 bg-[#1D1929] p-8 text-center">
        <h1 className="font-heading text-xl">Admin page could not be loaded</h1>
        <p className="mt-2 text-sm text-white/60">Please try again.</p>
        <button type="button" onClick={retry} className="mt-5 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:opacity-90">আবার চেষ্টা</button>
      </div>
    </main>
  );
}
