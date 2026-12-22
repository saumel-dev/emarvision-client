import { notFound } from "next/navigation";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import { createDefaultServiceConfig } from "@/app/lib/serviceConfigDefaults";
import ServiceConfigEditor from "./ServiceConfigEditor";

export const dynamic = "force-dynamic";

export default async function ServiceManagePage({ params }) {
  await requireAdminPage();
  const { productId } = await params;
  await connectDB();
  const product = await Product.findOne({ productId, itemType: "service" }).select("productId titleEn category price").lean();
  if (!product) notFound();

  const config = await ServiceConfig.findOne({ productId }).lean() ?? createDefaultServiceConfig(productId, product.price);
  return <ServiceConfigEditor product={JSON.parse(JSON.stringify(product))} initialConfig={JSON.parse(JSON.stringify(config))} />;
}
