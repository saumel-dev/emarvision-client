import { routing } from "@/i18n/routing";
import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { buildSitemapUrls } from "@/app/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  let activeServiceIds = [];

  try {
    await connectDB();
    const visibleServices = await Product.find({ itemType: "service", visible: true }).select("productId").lean();
    const productIds = visibleServices.map(({ productId }) => productId);
    if (productIds.length) {
      const activeConfigs = await ServiceConfig.find({
        productId: { $in: productIds },
        "description.status": "active",
      }).select("productId").lean();
      activeServiceIds = activeConfigs.map(({ productId }) => productId);
    }
  } catch {
    // Keep the locale homepages available in the sitemap when MongoDB is unavailable.
  }

  return buildSitemapUrls(routing.locales, activeServiceIds).map((url) => ({
    url,
    changeFrequency: "weekly",
    priority: url.split("/").length === 4 ? 1 : 0.7,
  }));
}
