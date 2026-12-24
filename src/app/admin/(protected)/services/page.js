import Link from "next/link";
import { BriefcaseBusiness, Settings2 } from "lucide-react";
import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import AdminPagination from "@/Components/admin/AdminPagination";
import { resolveAdminPage } from "@/app/lib/adminPagination";

export const dynamic = "force-dynamic";

export default async function ServicesPage({ searchParams }) {
  await requireAdminPage();
  const sp = await searchParams;
  await connectDB();
  const filter = { itemType: "service" };
  const total = await Product.countDocuments(filter);
  const pagination = resolveAdminPage(sp?.page, total);
  const services = await Product.find(filter).sort({ productId: 1, _id: 1 }).skip(pagination.skip).limit(pagination.pageSize).lean();
  const configs = await ServiceConfig.find({ productId: { $in: services.map((service) => service.productId) } }).select("productId description.status pricing").lean();
  const configByProduct = Object.fromEntries(configs.map((config) => [config.productId, config]));

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-normal text-white">Services</h1>
          <p className="mt-1 text-sm text-white/50">Manage service content, workflow and payment settings.</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white/60">{total} services</span>
      </div>

      {services.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#1D1929] px-6 py-16 text-center">
          <BriefcaseBusiness size={38} className="mx-auto mb-3 text-white/25" />
          <h2 className="font-heading text-lg text-white">No services found</h2>
          <p className="mt-2 text-sm text-white/50">Services are read from the existing products collection.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1D1929]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left">
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">ID</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Service</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Category</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Config status</th>
                  <th className="px-5 py-3.5 text-right text-xs font-medium uppercase tracking-wider text-white/40">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {services.map((service, index) => {
                  const config = configByProduct[service.productId];
                  const status = config?.description?.status ?? "not configured";
                  const price = getServiceCatalogPrice(config?.pricing, service.price);
                  return (
                    <tr key={String(service._id)} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-mono text-xs text-white/40">{pagination.skip + index + 1}</td>
                      <td className="px-5 py-4">
                        <p className="text-white">{service.titleEn}</p>
                        <p className="mt-1 text-xs text-white/40">Website price: {price.toLocaleString("en-US", { maximumFractionDigits: 2 })} {config?.pricing?.currency || "SAR"}</p>
                      </td>
                      <td className="px-5 py-4 text-white/60">{service.category}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs ${status === "active" ? "bg-emerald-500/15 text-emerald-300" : status === "hidden" ? "bg-white/5 text-white/40" : "bg-amber-500/15 text-amber-300"}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link href={`/admin/services/${encodeURIComponent(service.productId)}`} className="inline-flex items-center gap-2 rounded-xl bg-brand px-3.5 py-2 text-sm font-medium text-white hover:opacity-90">
                          <Settings2 size={15} /> Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <AdminPagination pathname="/admin/services" searchParams={sp} {...pagination} total={total} />
    </div>
  );
}
