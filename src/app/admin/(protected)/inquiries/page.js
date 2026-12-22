import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Inquiry from "@/app/lib/models/Inquiry";
import Link from "next/link";
import InquiryStatusPicker from "./InquiryStatusPicker";
import SearchInput from "@/Components/admin/SearchInput";
import { Download } from "lucide-react";
import enMessages from "../../../../../messages/en.json";

const SERVICE_LABELS = Object.fromEntries(
  Object.entries(enMessages.Services.items).map(([k, v]) => [k, v.title])
);

function StatusBadge({ status }) {
  const map = {
    new: "bg-blue-500/15 text-blue-300 border border-blue-500/25",
    in_progress: "bg-amber-500/15 text-amber-300 border border-amber-500/25",
    closed: "bg-white/5 text-white/40 border border-white/10",
  };
  const label = { new: "New", in_progress: "In Progress", closed: "Closed" };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${map[status] ?? map.new}`}>
      {label[status] ?? status}
    </span>
  );
}

export default async function InquiriesPage({ searchParams }) {
  await requireAdminPage();
  const sp = await searchParams;
  const filter = sp?.status ?? "";
  const q = sp?.q?.trim() ?? "";
  const page = Math.max(1, Number(sp?.page ?? 1));
  const limit = 20;

  await connectDB();

  const baseQuery = filter ? { status: filter } : {};
  const query = q
    ? {
        ...baseQuery,
        $or: [
          { name: { $regex: q, $options: "i" } },
          { email: { $regex: q, $options: "i" } },
          { company: { $regex: q, $options: "i" } },
        ],
      }
    : baseQuery;

  const [inquiries, total] = await Promise.all([
    Inquiry.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Inquiry.countDocuments(query),
  ]);

  const pages = Math.ceil(total / limit);

  const buildHref = (overrides) => {
    const p = { ...(filter && { status: filter }), ...(q && { q }), ...overrides };
    const qs = new URLSearchParams(p).toString();
    return `/admin/inquiries${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="font-heading text-2xl font-normal text-white">Inquiries</h1>
          <p className="mt-1 text-sm text-white/50">
            {q ? `${total} results for "${q}"` : `${total} total`}
          </p>
        </div>

        <SearchInput placeholder="Search name, email…" className="w-52" />

        {/* Status filter tabs */}
        <div className="flex gap-2">
          {["", "new", "in_progress", "closed"].map((s) => (
            <Link
              key={s}
              href={buildHref(s ? { status: s, page: 1 } : { page: 1 })}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                filter === s
                  ? "bg-brand text-white"
                  : "text-white/50 hover:text-white hover:bg-white/5"
              }`}
            >
              {s === "" ? "All" : s === "in_progress" ? "In Progress" : s.charAt(0).toUpperCase() + s.slice(1)}
            </Link>
          ))}
        </div>

        {/* Export CSV */}
        <Link
          href="/api/admin/inquiries/export"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
          title="Export all inquiries as CSV"
        >
          <Download size={14} />
          Export CSV
        </Link>
      </div>

      {/* Table */}
      {inquiries.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] px-6 py-16 text-center">
          <p className="font-heading text-lg text-white">No inquiries found</p>
          <p className="mt-2 text-sm text-white/50">
            {filter || q ? "Try a different filter or search." : "Submissions from the contact form will appear here."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left">
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">From</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Phone</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Company</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Interest</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Status</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Date</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {inquiries.map((inq) => (
                  <tr key={String(inq._id)} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <p className="text-white">{inq.name}</p>
                      <p className="text-xs text-white/40">{inq.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-white/60">{inq.phone || "—"}</td>
                    <td className="px-5 py-3.5 text-white/60">{inq.company || "—"}</td>
                    <td className="px-5 py-3.5 text-white/60">
                      {inq.serviceReference?.title || (inq.interest ? SERVICE_LABELS[inq.interest] ?? inq.interest : "—")}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={inq.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-white/40">
                      {new Date(inq.createdAt).toLocaleDateString("en-US", {
                        year: "numeric", month: "short", day: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/inquiries/${inq._id}`}
                          className="text-xs text-brand-light/70 hover:text-brand-light"
                        >
                          View
                        </Link>
                        <InquiryStatusPicker id={String(inq._id)} current={inq.status} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 px-5 py-3">
              <p className="text-xs text-white/40">Page {page} of {pages}</p>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={buildHref({ page: page - 1 })}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:text-white"
                  >
                    Previous
                  </Link>
                )}
                {page < pages && (
                  <Link
                    href={buildHref({ page: page + 1 })}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:text-white"
                  >
                    Next
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
