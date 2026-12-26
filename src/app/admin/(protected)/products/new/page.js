import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import ProductForm from "../ProductForm";

export default async function NewProductPage({ searchParams }) {
  await requireAdminPage();
  const params = await searchParams;
  const itemType = params?.type === "service" ? "service" : "product";

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link
          href={`/admin/products?type=${itemType}`}
          className="inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors"
        >
          <ChevronLeft size={15} />
          Back to products
        </Link>
        <h1 className="mt-3 font-heading text-2xl font-normal text-white">Add {itemType}</h1>
        <p className="mt-1 text-sm text-white/50">Create a new {itemType} in the catalog.</p>
      </div>

      <div className="max-w-[600px] rounded-2xl border border-white/10 bg-[#1D1929] p-6">
        <ProductForm mode="create" initial={{ itemType }} />
      </div>
    </div>
  );
}
