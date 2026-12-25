"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { canTransformCloudinaryImage, cloudinaryImageLoader } from "@/app/lib/cloudinaryImageLoader";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "motion/react";

const PAGE_SIZE = 6;
const FALLBACK_COVER = "/assets/product-cover.svg";


// Map locale code → product title/description field name in MongoDB
const TITLE_FIELD = { en: "titleEn", ar: "titleAr", bn: "titleBn", hi: "titleHi", id: "titleId" };
const DESC_FIELD = { en: "descriptionEn", ar: "descriptionAr", bn: "descriptionBn", hi: "descriptionHi", id: "descriptionId" };

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function ProductCover({ src, index }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-[#171124]">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-[linear-gradient(110deg,#171124_8%,#2a2040_18%,#171124_33%)] bg-[length:200%_100%]"
        />
      )}
      <Image
        src={src}
        loader={canTransformCloudinaryImage(src) ? cloudinaryImageLoader : undefined}
        alt=""
        fill
        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 100vw"
        className={`object-cover transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
        unoptimized={src !== FALLBACK_COVER && !canTransformCloudinaryImage(src)}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
      <span
        aria-hidden="true"
        className="absolute end-4 top-4 rounded-md bg-black/30 px-2 py-1 text-xs text-white/80 backdrop-blur-sm"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
    </div>
  );
}

function CategoriesSection() {
  const t = useTranslations("Categories");
  const ts = useTranslations("Services");
  const locale = useLocale();

  const searchParams = useSearchParams();
  const router = useRouter();
  const urlCategory = searchParams.get("category");
  const itemType = searchParams.get("type") === "service" ? "service" : "product";

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const category = categories.some((item) => item.slug === urlCategory) ? urlCategory : categories[0]?.slug;
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Fetch every bounded page in order; category and text filtering stay local.
  useEffect(() => {
    let cancelled = false;
    async function loadAllProducts() {
      setLoading(true);
      setLoadFailed(false);
      const allProducts = [];
      try {
        for (let page = 1; ; page += 1) {
          const response = await fetch(`/api/products?itemType=${itemType}&page=${page}&limit=100`, { cache: "no-store" });
          if (!response.ok) throw new Error("Catalogue page failed");
          const data = await response.json();
          if (!Array.isArray(data)) throw new Error("Invalid catalogue response");
          allProducts.push(...data);
          if (data.length < 100) break;
        }
        if (!cancelled) setProducts(allProducts);
      } catch {
        if (!cancelled) {
          setProducts([]);
          setLoadFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadAllProducts();
    return () => { cancelled = true; };
  }, [itemType]);

  useEffect(() => {
    fetch(`/api/categories?type=${itemType}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]));
  }, [itemType]);

  const numberFormat = useMemo(
    () => new Intl.NumberFormat(`${locale}-u-nu-latn`),
    [locale]
  );

  const titleField = TITLE_FIELD[locale] ?? "titleEn";
  const descField = DESC_FIELD[locale] ?? "descriptionEn";

  const getSaleInfo = (p) => {
    const { discountType, discountValue, price } = p;
    if (!discountType || discountType === "none" || !discountValue) return null;
    const sale =
      discountType === "percentage"
        ? Math.round(price * (1 - discountValue / 100))
        : price - discountValue;
    const badge =
      discountType === "percentage"
        ? `${discountValue}% OFF`
        : `${numberFormat.format(discountValue)} SAR OFF`;
    return { salePrice: Math.max(0, sale), badge };
  };

  // Get localised title, fall back to English
  const getTitle = (p) => p[titleField] || p.titleEn || "";
  const getDesc = (p) => p[descField] || p.descriptionEn || "";
  const getPrice = (p) => {
    const pricing = p.service?.pricing;
    if (p.itemType !== "service" || !pricing) return { amount: numberFormat.format(p.price), currency: "SAR", note: "", contact: false };
    if (pricing.mode === "contact") return { contact: true, note: t("contactPrice") };
    const values = [pricing.packages?.length ? Math.min(...pricing.packages.map((item) => Number(item.price) || 0)) : Number(pricing.basePrice) || 0];
    const base = values[0];
    const vat = pricing.vat?.enabled ? (pricing.vat.type === "percentage" ? base * pricing.vat.value / 100 : pricing.vat.value) : 0;
    const fee = pricing.extraFee?.enabled ? (pricing.extraFee.type === "percentage" ? base * pricing.extraFee.value / 100 : pricing.extraFee.value) : 0;
    return { amount: numberFormat.format(base + vat + fee), currency: pricing.currency || "SAR", note: pricing.packages?.length ? t("fromPrice") : "", contact: false };
  };

  const searching = query.trim() !== "";

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return products.filter((p) =>
        `${getTitle(p)} ${getDesc(p)}`.toLowerCase().includes(q)
      );
    }
    return products.filter((p) => p.category === category);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, products, titleField, descField]);

  const shown = list.slice(0, visible);
  const hasMore = list.length > visible;

  const selectCategory = (slug) => {
    setQuery("");
    setVisible(PAGE_SIZE);
    const url = new URL(window.location.href);
    url.searchParams.set("category", slug);
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  };

  const selectItemType = (nextType) => {
    setQuery("");
    setVisible(PAGE_SIZE);
    const url = new URL(window.location.href);
    url.searchParams.set("type", nextType);
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  };

  const onSearch = (value) => {
    setQuery(value);
    setVisible(PAGE_SIZE);
  };

  const askAbout = (p) => {
    window.dispatchEvent(
      new CustomEvent("product-inquiry", {
        detail: { id: p.productId, title: getTitle(p) },
      })
    );
  };

  return (
    <section
      className="bg-[#090710] px-5 pt-16 pb-20 lg:px-10 lg:pt-20 lg:pb-24 xl:px-20"
    >
      <div className="mx-auto max-w-[1284px]">
        {/* Heading + search */}
        <header className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <h2 className="heading-tracking max-w-[520px] font-heading text-[32px] leading-9 font-normal text-white lg:text-5xl lg:leading-[56px]">
            {t("heading")}
          </h2>

          <div className="relative w-full lg:w-[360px]">
            <span className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-white/60">
              <SearchIcon />
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchLabel")}
              className="h-12 w-full rounded-full border border-white/10 bg-[#1D1929] ps-11 pe-11 text-sm text-white transition-colors placeholder:text-white/50 hover:border-white/20 focus:border-brand-light/50"
            />
            {searching && (
              <button
                type="button"
                onClick={() => onSearch("")}
                aria-label={t("clearSearch")}
                className="absolute inset-y-0 end-3 my-auto flex size-7 cursor-pointer items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
          </div>
        </header>

        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={t("itemTypesLabel")}>
          {[
            { value: "product", label: t("tabs.products") },
            { value: "service", label: t("tabs.services") },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={itemType === tab.value}
              onClick={() => selectItemType(tab.value)}
              className={`rounded-full px-5 py-2.5 text-sm transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light ${
                itemType === tab.value
                  ? "bg-brand text-white"
                  : "bg-[#1D1929] text-white/70 hover:bg-[#241A38] hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-12 lg:grid-cols-[280px_1fr]">
          {/* Sidebar categories */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <ul
              aria-label={t("categoriesLabel")}
              className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              {categories.map((c) => {
                const active = !searching && category === c.slug;
                return (
                  <li key={c.slug} className="shrink-0 lg:shrink">
                    <button
                      type="button"
                      onClick={() => selectCategory(c.slug)}
                      aria-pressed={active}
                      className={`inline-flex h-11 w-full cursor-pointer items-center rounded-full px-5 text-start text-sm whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light ${
                        active
                          ? "bg-brand text-white"
                          : "bg-[#1D1929] text-white/70 hover:bg-[#241A38] hover:text-white"
                      }`}
                    >
                      {c.name || ts(`items.${c.key}.title`)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Products grid */}
          <div>
            {loading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-80 animate-pulse rounded-xl border border-white/10 bg-[#241A38]"
                  />
                ))}
              </div>
            ) : loadFailed ? (
              <div className="rounded-xl border border-white/10 bg-[#241A38] px-6 py-16 text-center">
                <p className="font-heading text-xl text-white">{t("noResults")}</p>
                <p className="mt-2 text-base text-white/70">{t("noResultsHint")}</p>
              </div>
            ) : list.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#241A38] px-6 py-16 text-center">
                <p className="font-heading text-xl text-white">{t("noResults")}</p>
                <p className="mt-2 text-base text-white/70">{t("noResultsHint")}</p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((p, i) => {
                  const title = getTitle(p);
                  const desc = getDesc(p);
                  const cover = p.coverImage || FALLBACK_COVER;
                  const sale = getSaleInfo(p);
                  const displayPrice = getPrice(p);
                  const serviceHref = `/${locale}/services/${encodeURIComponent(p.productId)}`;
                  return (
                    <motion.li
                      key={p._id ?? p.productId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.5,
                        ease: [0.22, 1, 0.36, 1],
                        delay: (i % PAGE_SIZE) * 0.05,
                      }}
                      className="product-card group relative isolate flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#241A38] transition-[translate,border-color,box-shadow] duration-300 ease-out focus-within:border-brand-light/30 hover:-translate-y-1 hover:border-brand-light/30 hover:shadow-[0_24px_60px_-24px_rgba(99,62,233,0.6)]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-[radial-gradient(70%_100%_at_50%_100%,rgba(99,62,233,0.45),transparent)] opacity-70 transition-opacity duration-500 group-focus-within:opacity-100 group-hover:opacity-100"
                      />

                      <div className="relative">
                        {p.itemType === "service" ? (
                          <a href={serviceHref} aria-label={`${t("viewDetails")}: ${title}`} className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light">
                            <ProductCover src={cover} index={i} />
                          </a>
                        ) : <ProductCover src={cover} index={i} />}
                        {sale && (
                          <span className="absolute start-4 bottom-4 rounded-full bg-gradient-to-r from-brand to-brand-light px-3 py-0.5 text-xs font-semibold text-white shadow-[0_0_12px_rgba(99,62,233,0.6)]">
                            {sale.badge}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <p className="text-sm text-white/70">
                          {categories.find((item) => item.slug === p.category)?.name || ts(`items.${categories.find((item) => item.slug === p.category)?.key}.title`)}
                        </p>

                        <h3 className="mt-3 font-heading text-lg leading-6 font-medium text-white">
                          {p.itemType === "service" ? <a href={serviceHref} className="hover:text-brand-light">{title}</a> : title}
                        </h3>

                        <p className="mt-2 text-sm leading-5 text-white/70">{desc}</p>

                        <p className="mt-5 flex items-baseline gap-2 font-heading text-2xl text-white">
                          {displayPrice.contact ? displayPrice.note : <>
                          <span>
                            {displayPrice.currency || "SAR"} — {displayPrice.amount}
                          </span>
                          {displayPrice.note ? <span className="text-sm text-white/60">{displayPrice.note}</span> : null}
                          {p.itemType !== "service" && sale ? (
                            <span className="text-base text-white/40 line-through">
                              {numberFormat.format(p.price)}
                            </span>
                          ) : p.itemType !== "service" && p.oldPrice ? (
                            <span className="text-base text-white/40 line-through">
                              {numberFormat.format(p.oldPrice)}
                            </span>
                          ) : null}</>}
                        </p>


                        {p.itemType === "service" ? (
                          <div className="mt-auto flex flex-col gap-2 pt-6 sm:flex-row">
                            <a href={serviceHref} className="flex min-h-12 items-center justify-center whitespace-nowrap rounded-full bg-brand px-3 text-sm font-medium text-white transition hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light sm:h-12 sm:min-w-30 sm:flex-1">
                              {t("viewDetails")}
                            </a>
                            <a href="#contact" onClick={() => askAbout(p)} aria-label={`${t("requestDetails")}: ${title}`} className="relative z-10 flex min-h-12 items-center justify-center whitespace-nowrap rounded-full border border-white/15 bg-[#1A1230] px-3 text-sm font-medium text-white/80 transition hover:border-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light sm:h-12 sm:flex-none sm:px-4">
                              {t("requestDetails")}
                            </a>
                          </div>
                        ) : (
                          <div className="mt-auto pt-6">
                            <a
                              href="#contact"
                              onClick={() => askAbout(p)}
                              aria-label={`${t("requestDetails")}: ${title}`}
                              className="flex h-12 w-full items-center justify-center rounded-full border border-white/15 bg-[#1A1230] px-5 text-base font-medium text-white transition-[background-color,border-color,box-shadow,scale] duration-300 group-focus-within:border-brand group-focus-within:bg-brand group-hover:border-brand group-hover:bg-brand group-hover:shadow-[0_0_32px_rgba(99,62,233,0.5)] active:scale-[0.97] active:bg-brand after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light"
                            >
                              {t("requestDetails")}
                            </a>
                          </div>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            )}

            {!loading && list.length > 0 && (
              <div className="mt-10 flex flex-col items-center gap-4">
                <p className="text-sm text-white/60" aria-live="polite">
                  {t("showing", { shown: shown.length, total: list.length })}
                </p>
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + PAGE_SIZE)}
                    className="h-12 cursor-pointer rounded-full border border-white/10 bg-[#1D1929] px-7 text-base text-white transition-[background-color,border-color,box-shadow,scale] duration-300 hover:border-brand hover:bg-brand hover:shadow-[0_0_32px_rgba(99,62,233,0.5)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light"
                  >
                    {t("loadMore")}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Categories() {
  return (
    <div id="categories">
      <Suspense
        fallback={<section className="min-h-[600px] bg-[#090710]" />}
      >
        <CategoriesSection />
      </Suspense>
    </div>
  );
}
