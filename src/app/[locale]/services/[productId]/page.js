import ServiceDetail from "@/Components/ServiceDetail";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { createPageMetadata, localizedAlternates, ORGANIZATION_JSON_LD, serializeJsonLd } from "@/app/lib/seo";

async function getPublicService(productId) {
  try {
    await connectDB();
    const product = await Product.findOne({ productId, itemType: "service", visible: true }).lean();
    if (!product) return { available: true, product: null };
    const config = await ServiceConfig.findOne({ productId }).select("description.status description.short description.enabled").lean();
    if (config && config.description?.status !== "active") return { available: true, product: null };
    return { available: true, product, config };
  } catch {
    return { available: false, product: null };
  }
}

const localized = (value, locale) => value?.[locale] || value?.en || "";

export async function generateMetadata({ params }) {
  const { locale, productId } = await params;
  const result = await getPublicService(productId);
  if (!result.product) {
    return createPageMetadata({ locale, path: `services/${encodeURIComponent(productId)}`, title: "Service | Emarvision", description: "Explore service details from Emarvision.", imageAlt: "Emarvision service" });
  }
  const suffix = ({ en: "En", ar: "Ar", bn: "Bn", hi: "Hi", id: "Id" })[locale];
  const title = result.product[`title${suffix}`] || result.product.titleEn;
  const description = result.config?.description?.enabled
    ? localized(result.config.description.short, locale) || result.product[`description${suffix}`]
    : result.product[`description${suffix}`];
  return createPageMetadata({ locale, path: `services/${encodeURIComponent(productId)}`, title: `${title} | Emarvision`, description: description || title, imageAlt: title });
}

export default async function ServiceDetailPage({ params }) {
  const { locale, productId } = await params;
  const t = await getTranslations("PublicStatus");
  const result = await getPublicService(productId);
  if (result.available && !result.product) notFound();
  if (!result.available) return <main className="min-h-[60vh] bg-[#090710] px-5 py-20 text-center text-white">{t("serviceUnavailable")}</main>;
  const suffix = ({ en: "En", ar: "Ar", bn: "Bn", hi: "Hi", id: "Id" })[locale];
  const name = result.product[`title${suffix}`] || result.product.titleEn;
  const description = result.config?.description?.enabled
    ? localized(result.config.description.short, locale) || result.product[`description${suffix}`]
    : result.product[`description${suffix}`];
  const serviceUrl = localizedAlternates(`${locale}/services/${encodeURIComponent(productId)}`).canonical;
  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${serviceUrl}#service`,
    name,
    ...(description ? { description } : {}),
    url: serviceUrl,
    provider: { "@id": ORGANIZATION_JSON_LD["@id"] },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(serviceJsonLd) }} />
      <ServiceDetail productId={productId} />
    </>
  );
}
