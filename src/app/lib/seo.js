export const SITE_URL = "https://www.emarvision.com";

const locales = ["en", "ar", "bn", "hi", "id"];

export function localizedAlternates(path = "") {
  const parts = path.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
  const routePath = locales.includes(parts[0]) ? parts.slice(1).join("/") : parts.join("/");
  const normalizedPath = routePath ? `/${routePath}` : "";
  const languages = Object.fromEntries(locales.map((locale) => [locale, `${SITE_URL}/${locale}${normalizedPath}`]));
  languages["x-default"] = languages.en;
  const currentLocale = locales.includes(parts[0]) ? parts[0] : "en";
  return { canonical: `${SITE_URL}/${currentLocale}${normalizedPath}`, languages };
}

export function createPageMetadata({ locale, path = "", title, description, imageAlt }) {
  const alternates = localizedAlternates(`${locale}${path ? `/${path}` : ""}`);
  const image = { url: "/assets/hero-bg.png", alt: imageAlt };
  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      url: alternates.canonical,
      title,
      description,
      siteName: "Emarvision",
      locale,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
