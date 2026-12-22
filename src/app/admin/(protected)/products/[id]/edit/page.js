import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { notFound } from "next/navigation";
import ProductForm from "../../ProductForm";

export default async function EditProductPage({ params }) {
  await requireAdminPage();
  const { id } = await params;
  await connectDB();
  const product = await Product.findById(id).lean();
  if (!product) notFound();
  const serviceConfig = product.itemType === "service"
    ? await ServiceConfig.findOne({ productId: product.productId }).select("pricing").lean()
    : null;

  const initial = {
    productId: product.productId,
    itemType: product.itemType,
    category: product.category,
    price: product.itemType === "service"
      ? getServiceCatalogPrice(serviceConfig?.pricing, product.price)
      : product.price,
    oldPrice: product.oldPrice ?? "",
    visible: product.visible,
    coverImage: product.coverImage ?? "",
    discountType: product.discountType ?? "none",
    discountValue: product.discountValue ?? "",
    titleEn: product.titleEn ?? "",
    titleAr: product.titleAr ?? "",
    titleBn: product.titleBn ?? "",
    titleHi: product.titleHi ?? "",
    titleId: product.titleId ?? "",
    descriptionEn: product.descriptionEn ?? "",
    descriptionAr: product.descriptionAr ?? "",
    descriptionBn: product.descriptionBn ?? "",
    descriptionHi: product.descriptionHi ?? "",
    descriptionId: product.descriptionId ?? "",
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <Link
          href={`/admin/products?type=${product.itemType === "service" ? "service" : "product"}`}
          className="inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors"
        >
          <ChevronLeft size={15} />
          Back to products
        </Link>
        <h1 className="mt-3 font-heading text-2xl font-normal text-white">
          Edit {product.itemType === "service" ? "service" : "product"}
        </h1>
        <p className="mt-1 text-sm text-white/50">
          #{product.productId} · {product.titleEn}
        </p>
      </div>

      <div className="max-w-[600px] rounded-2xl border border-white/10 bg-[#1D1929] p-6">
        <ProductForm mode="edit" initial={initial} productId={id} />
      </div>
    </div>
  );
}
