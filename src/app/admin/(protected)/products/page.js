import { connectDB } from "@/app/lib/db";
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

const catLabelMap = Object.fromEntries(
  categories.map((c) => [c.slug, enMessages.Services.items[c.key].title])
);

export default async function ProductsPage({ searchParams }) {
  const sp = await searchParams;
  const q = sp?.q?.trim() ?? "";

  await connectDB();

  const filter = q
    ? { $or: [
        { titleEn: { $regex: q, $options: "i" } },
        { productId: { $regex: q, $options: "i" } },
        { category: { $regex: q, $options: "i" } },
      ]}
    : {};

  const products = await Product.find(filter).sort({ productId: 1 }).lean();

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="font-heading text-2xl font-normal text-white">Products</h1>
          <p className="mt-1 text-sm text-white/50">
            {q ? `${products.length} results for "${q}"` : `${products.length} products in catalog`}
          </p>
        </div>
        <SearchInput placeholder="Search products…" className="w-56" />
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          <Plus size={16} />
          Add product
        </Link>
      </div>

      <BulkCoverUpload
        products={products.map(({ productId, titleEn, coverImage }) => ({
          productId,
          titleEn,
          coverImage,
        }))}
      />

      {/* Table */}
      {products.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] px-6 py-16 text-center">
          <p className="font-heading text-lg text-white">
            {q ? "No products match your search" : "No products yet"}
          </p>
          <p className="mt-2 text-sm text-white/50">
            {q
              ? "Try a different keyword."
              : "Go to the Dashboard and seed the 88 default products, or add one manually."}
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
                {products.map((p) => (
                  <tr key={String(p._id)} className="group hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-mono text-xs text-white/40">{p.productId}</td>
                    <td className="px-5 py-3.5">
                      <p className="line-clamp-1 text-white">{p.titleEn}</p>
                    </td>
                    <td className="px-5 py-3.5 text-white/60">
                      {catLabelMap[p.category] ?? p.category}
                    </td>
                    <td className="px-5 py-3.5 text-right font-heading">
                      <span className="text-white">{p.price.toLocaleString("en-US")}</span>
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
                      <ProductActions id={String(p._id)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
