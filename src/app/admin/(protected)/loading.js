export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading admin page" className="p-6 lg:p-8">
      <div className="mb-8 h-8 w-48 animate-pulse rounded-lg bg-white/10" />

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-2xl border border-white/10 bg-[#1D1929]"
          />
        ))}
      </div>

      <div className="mb-6 h-64 animate-pulse rounded-2xl border border-white/10 bg-[#1D1929]" />

      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="h-14 animate-pulse rounded-xl border border-white/10 bg-[#1D1929]"
          />
        ))}
      </div>
    </div>
  );
}
