"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { canTransformCloudinaryImage, cloudinaryImageLoader } from "@/app/lib/cloudinaryImageLoader";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

export default function ServiceDetail({ productId }) {
  const locale = useLocale();
  const t = useTranslations("ServiceDetail");
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch(`/api/services/${encodeURIComponent(productId)}`, { cache: "no-store" })
      .then((response) => { if (!response.ok) throw new Error("not-found"); return response.json(); })
      .then(setData).catch(() => setFailed(true));
  }, [productId]);
  const text = (value) => value?.[locale] || value?.en || "";
  const money = (price, currency) => `${new Intl.NumberFormat(`${locale}-u-nu-latn`).format(price)} ${currency || "SAR"}`;
  const final = (price, pricing) => price + (pricing.vat?.enabled ? pricing.vat.type === "percentage" ? price * pricing.vat.value / 100 : pricing.vat.value : 0) + (pricing.extraFee?.enabled ? pricing.extraFee.type === "percentage" ? price * pricing.extraFee.value / 100 : pricing.extraFee.value : 0);
  if (!data && !failed) return <main className="min-h-[60vh] bg-[#090710] px-5 py-20 text-center text-white/60">{t("loading")}</main>;
  if (failed) return <main className="min-h-[60vh] bg-[#090710] px-5 py-20 text-center text-white"><h1 className="text-2xl">{t("notFound")}</h1></main>;
  const { product, description, documents, pricing } = data;
  const name = text(product.title) || product.title.en;
  const short = text(description?.short) || text(product.description);
  const long = text(description?.long) || text(product.description);
  const priceItems = pricing?.packages?.length ? pricing.packages : [{ name: {}, description: {}, price: pricing?.basePrice ?? product.price }];
  return <main className="min-h-screen bg-[#090710] px-5 py-12 text-white lg:px-10 lg:py-20" dir={locale === "ar" ? "rtl" : "ltr"}>
    <article className="mx-auto max-w-5xl">
      <h1 className="font-heading text-3xl lg:text-5xl">{name}</h1>
      {short && <p className="mt-4 text-lg text-white/70">{short}</p>}
      {description?.gallery?.length > 0 && <div className="mt-8 grid gap-4 sm:grid-cols-2">{description.gallery.map((image) => { const transform = canTransformCloudinaryImage(image.url); return <div key={image.url} className="relative aspect-video overflow-hidden rounded-2xl"><Image src={image.url} alt={text(image.alt) || name} fill loader={transform ? cloudinaryImageLoader : undefined} unoptimized={!transform} sizes="(min-width: 1024px) 40rem, (min-width: 640px) 50vw, 100vw" className="object-cover" /></div>; })}</div>}
      {long && <section className="mt-10"><h2 className="text-2xl">{t("description")}</h2><p className="mt-3 whitespace-pre-line text-white/70">{long}</p></section>}
      {description?.faqs?.length > 0 && <section className="mt-10"><h2 className="text-2xl">{t("faqs")}</h2><div className="mt-4 space-y-3">{description.faqs.map((faq, index) => <details key={index} className="rounded-xl border border-white/10 p-4"><summary className="cursor-pointer">{text(faq.question)}</summary><p className="mt-3 text-white/70">{text(faq.answer)}</p></details>)}</div></section>}
      {documents.length > 0 && <section className="mt-10"><h2 className="text-2xl">{t("documents")}</h2><ul className="mt-4 list-inside list-disc space-y-3 text-white/70">{documents.map((doc, index) => <li key={index}><strong>{text(doc.name)}</strong>{doc.required ? ` · ${t("required")}` : ` · ${t("optional")}`}<p>{text(doc.description)} ({doc.allowedTypes.join(", ")}, max ${doc.maxFileSizeMb} MB)</p></li>)}</ul></section>}
      {pricing && <section className="mt-10"><h2 className="text-2xl">{t("pricing")}</h2>{pricing.mode === "contact" ? <p className="mt-4">{t("contactPrice")}</p> : <ul className="mt-4 space-y-3">{priceItems.map((item, index) => <li key={index} className="rounded-xl border border-white/10 p-4"><strong>{text(item.name) || (pricing.packages?.length ? `${t("package")} ${index + 1}` : name)}</strong><p>{text(item.description)}</p><p className="mt-2 text-xl">{money(final(item.price, pricing), pricing.currency)}</p></li>)}</ul>}</section>}
      <div className="mt-10 flex flex-wrap gap-3">{data.applyAvailable && <Link href={`/${locale}/apply/${encodeURIComponent(product.productId)}`} className="inline-flex rounded-full bg-brand px-7 py-3 text-white">{t("applyNow")}</Link>}<a href="#contact" onClick={() => window.dispatchEvent(new CustomEvent("product-inquiry", { detail: { id: product.productId, title: name, itemType: "service" } }))} className="inline-flex rounded-full border border-current/20 px-7 py-3">{t("requestDetails")}</a></div>
    </article>
  </main>;
}
