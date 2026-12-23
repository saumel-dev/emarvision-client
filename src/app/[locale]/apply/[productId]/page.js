import ApplicationWizard from "@/Components/ApplicationWizard";
import { notFound } from "next/navigation";
import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";

export const metadata = { robots: { index: false, follow: false } };

export default async function ApplyServicePage({ params }) {
  const { productId } = await params;
  try {
    await connectDB();
    const [product, config] = await Promise.all([
      Product.findOne({ productId, itemType: "service", visible: true }).select("productId").lean(),
      ServiceConfig.findOne({ productId }).select("description.status applicationForm.enabled documents.enabled").lean(),
    ]);
    if (!product || !config || config.description?.status !== "active" || (!config.applicationForm?.enabled && !config.documents?.enabled)) notFound();
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_NOT_FOUND")) throw error;
    notFound();
  }
  return <ApplicationWizard productId={productId} />;
}
