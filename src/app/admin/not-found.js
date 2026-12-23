import Link from "next/link";

export default function AdminNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090710] px-6 text-white">
      <div className="max-w-md rounded-2xl border border-white/10 bg-[#1D1929] p-8 text-center">
        <p className="text-sm font-medium text-brand-light">404</p>
        <h1 className="mt-2 font-heading text-2xl font-normal">Admin page not found</h1>
        <p className="mt-3 text-sm text-white/50">The page you requested does not exist.</p>
        <Link href="/admin" className="mt-6 inline-flex rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:opacity-90">Back to dashboard</Link>
      </div>
    </main>
  );
}
