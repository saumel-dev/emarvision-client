import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Client from "@/app/lib/models/Client";
import Project from "@/app/lib/models/Project";
import Link from "next/link";
import { Plus, UserCircle } from "lucide-react";
import ClientActions from "./ClientActions";
import SearchInput from "@/Components/admin/SearchInput";
import { clientSearchTerm, escapeSearchRegex } from "@/app/lib/clientSearch";
import AdminPagination from "@/Components/admin/AdminPagination";
import { adminPaginationHref, resolveAdminPage } from "@/app/lib/adminPagination";

const statusStyle = {
  active: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25",
  vip: "bg-amber-500/15 text-amber-300 border border-amber-500/25",
  inactive: "bg-white/5 text-white/40 border border-white/10",
};

export default async function ClientsPage({ searchParams }) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = clientSearchTerm(sp?.q);

  await connectDB();

  const safeQuery = escapeSearchRegex(q);
  const filter = q
    ? { $or: [
        { name: { $regex: safeQuery, $options: "i" } },
        { company: { $regex: safeQuery, $options: "i" } },
        { email: { $regex: safeQuery, $options: "i" } },
        { region: { $regex: safeQuery, $options: "i" } },
      ]}
    : {};

  const total = await Client.countDocuments(filter);
  const pagination = resolveAdminPage(sp?.page, total);
  const clients = await Client.find(filter).sort({ createdAt: -1, _id: -1 }).skip(pagination.skip).limit(pagination.pageSize).lean();

  const ids = clients.map((c) => c._id);
  const counts = await Project.aggregate([
    { $match: { clientId: { $in: ids } } },
    { $group: {
      _id: "$clientId",
      total: { $sum: 1 },
      ongoing: { $sum: { $cond: [{ $eq: ["$status", "ongoing"] }, 1, 0] } },
    }},
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c]));

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="font-heading text-2xl font-normal text-white">Clients</h1>
          <p className="mt-1 text-sm text-white/50">
            {q ? `${total} results for "${q}"` : `${total} clients total`}
          </p>
        </div>
        <SearchInput placeholder="Search clients…" className="w-52" />
        <Link
          href="/admin/clients/new"
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          <Plus size={16} />
          Add client
        </Link>
      </div>

      {clients.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] px-6 py-16 text-center">
          <UserCircle size={40} className="mx-auto mb-3 text-white/20" />
          <p className="font-heading text-lg text-white">
            {q ? "No clients match your search" : "No clients yet"}
          </p>
          <p className="mt-2 text-sm text-white/50">
            {q ? "Try a different keyword." : "Add your first client to get started."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left">
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Client</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Region</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Status</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40 text-center">Projects</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40 text-center">Ongoing</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {clients.map((c) => {
                  const pc = countMap[String(c._id)];
                  return (
                    <tr key={String(c._id)} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5">
                        <Link href={`/admin/clients/${c._id}`} className="group">
                          <p className="text-white group-hover:text-brand-light transition-colors">{c.name}</p>
                          <p className="text-xs text-white/40">{c.company || c.email || "—"}</p>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-white/60">{c.region || "—"}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[c.status] ?? statusStyle.active}`}>
                          {c.status === "vip" ? "VIP" : c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center text-white/70">{pc?.total ?? 0}</td>
                      <td className="px-5 py-3.5 text-center">
                        {pc?.ongoing > 0 ? (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500/20 px-1.5 text-[10px] font-semibold text-amber-300">
                            {pc.ongoing}
                          </span>
                        ) : (
                          <span className="text-white/20">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <ClientActions id={String(c._id)} fallbackHref={clients.length === 1 && pagination.page > 1 ? adminPaginationHref("/admin/clients", sp, pagination.page - 1) : ""} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <AdminPagination pathname="/admin/clients" searchParams={sp} {...pagination} total={total} />
    </div>
  );
}
