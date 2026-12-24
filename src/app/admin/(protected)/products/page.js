import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Product from "@/app/lib/models/Product";
import { categories } from "@/data/products";
import enMessages from "../../../../../messages/en.json";
import Link from "next/link";
import { Plus } from "lucide-react";
import ProductActions from "./ProductActions";
import VisibilityToggle from "./VisibilityToggle";
import OfferButton from "./OfferButton";
import BulkCoverUpload from "./BulkCoverUpload";
import SearchInput from "@/Components/admin/SearchInput";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import AdminPagination from "@/Components/admin/AdminPagination";
import { adminPaginationHref, resolveAdminPage } from "@/app/lib/adminPagination";

const catLabelMap = Object.fromEntries(
  categories.map((c) => [c.slug, enMessages.Services.items[c.key].title])
);

const ITEM_TYPES = [
  { value: "product", label: "Products" },
  { value: "service", label: "Services" },
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default async function ProductsPage({ searchParams }) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = sp?.q?.trim() ?? "";
  const itemType = sp?.type === "service" ? "service" : "product";

  await connectDB();

  const safeQuery = escapeRegex(q);
  const filter = { itemType, ...(q
    ? { $or: [
        { titleEn: { $regex: safeQuery, $options: "i" } },
        { productId: { $regex: safeQuery, $options: "i" } },
        { category: { $regex: safeQuery, $options: "i" } },
      ]}
    : {}) };

  const total = await Product.countDocuments(filter);
  const pagination = resolveAdminPage(sp?.page, total);
  const [products, bulkProducts] = await Promise.all([
    Product.find(filter).sort({ productId: 1, _id: 1 }).skip(pagination.skip).limit(pagination.pageSize).lean(),
    Product.find(filter).select("productId titleEn coverImage").sort({ productId: 1, _id: 1 }).lean(),
  ]);
  const configs = itemType === "service"
    ? await ServiceConfig.find({ productId: { $in: products.map((product) => product.productId) } }).select("productId pricing").lean()
    : [];
  const configByProduct = Object.fromEntries(configs.map((config) => [config.productId, config]));

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex-1">
            <h1 className="font-heading text-2xl font-normal text-white">{itemType === "service" ? "Services" : "Products"}</h1>
          <p className="mt-1 text-sm text-white/50">
            {q ? `${total} results for "${q}"` : `${total} ${itemType}s in catalog`}
          </p>
        </div>
        <SearchInput placeholder="Search products…" className="w-56" />
        <Link
          href={`/admin/products/new?type=${itemType}`}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          <Plus size={16} />
          Add item
        </Link>
      </div>

      <nav className="mb-5 flex gap-2" aria-label="Catalog type">
        {ITEM_TYPES.map((tab) => (
          <Link
            key={tab.value}
            href={adminPaginationHref("/admin/products", { ...(q ? { q } : {}), type: tab.value }, 1)}
            aria-current={itemType === tab.value ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm ${itemType === tab.value ? "bg-brand text-white" : "bg-white/5 text-white/60"}`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <BulkCoverUpload
        products={bulkProducts.map(({ productId, titleEn, coverImage }) => ({
          productId,
          titleEn,
          coverImage,
        }))}
      />

      {/* Table */}
      {products.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] px-6 py-16 text-center">
          <p className="font-heading text-lg text-white">
            {q ? `No ${itemType}s match your search` : `No ${itemType}s yet`}
          </p>
          <p className="mt-2 text-sm text-white/50">
            {q
              ? "Try a different keyword."
              : `Add a ${itemType}, or seed the 88 default catalog items from the Dashboard.`}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left">
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">#</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Title</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Category</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40 text-right">Price (SAR)</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40 text-center">Visible</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40">Offer</th>
                  <th className="px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white/40 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((p, index) => {
                  const config = configByProduct[p.productId];
                  const price = p.itemType === "service" ? getServiceCatalogPrice(config?.pricing, p.price) : p.price;
                  return (
                  <tr key={String(p._id)} className="group hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-mono text-xs text-white/40">{pagination.skip + index + 1}</td>
                    <td className="px-5 py-3.5">
                      <p className="line-clamp-1 text-white">{p.titleEn}</p>
                    </td>
                    <td className="px-5 py-3.5 text-white/60">
                      {catLabelMap[p.category] ?? p.category}
                    </td>
                    <td className="px-5 py-3.5 text-right font-heading">
                      <span className="text-white">{price.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span>
                      {p.oldPrice && (
                        <span className="ml-2 text-xs text-white/30 line-through">
                          {p.oldPrice.toLocaleString("en-US")}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-center">
                        <VisibilityToggle id={String(p._id)} visible={p.visible} />
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <OfferButton
                        id={String(p._id)}
                        discountType={p.discountType ?? "none"}
                        discountValue={p.discountValue ?? 0}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <ProductActions id={String(p._id)} fallbackHref={products.length === 1 && pagination.page > 1 ? adminPaginationHref("/admin/products", sp, pagination.page - 1) : ""} />
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <AdminPagination pathname="/admin/products" searchParams={sp} {...pagination} total={total} />
    </div>
  );
}
