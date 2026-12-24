import Link from "next/link";
import { adminPaginationHref } from "@/app/lib/adminPagination";

export default function AdminPagination({ pathname, searchParams, page, pages, pageSize, total }) {
  if (pages <= 1) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav aria-label="Pagination" className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-white/50">
      <span>Showing {first}–{last} of {total}</span>
      <div className="flex items-center gap-2">
        {page > 1 ? <Link href={adminPaginationHref(pathname, searchParams, page - 1)} className="rounded-lg border border-white/10 px-3 py-2 text-white/75 hover:bg-white/5">Previous</Link> : <span aria-disabled="true" className="rounded-lg border border-white/10 px-3 py-2 opacity-30">Previous</span>}
        <span aria-current="page" className="px-2">Page {page} of {pages}</span>
        {page < pages ? <Link href={adminPaginationHref(pathname, searchParams, page + 1)} className="rounded-lg border border-white/10 px-3 py-2 text-white/75 hover:bg-white/5">Next</Link> : <span aria-disabled="true" className="rounded-lg border border-white/10 px-3 py-2 opacity-30">Next</span>}
      </div>
    </nav>
  );
}
