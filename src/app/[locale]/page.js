import Categories from "@/Components/Categories";
import Consultation from "@/Components/Consultation";
import Faq from "@/Components/Faq";
import Hero from "@/Components/Hero";
import HowItWorks from "@/Components/HowItWorks";
import LanguageSwitcher from "@/Components/LanguageSwitcher";
import Services from "@/Components/Services";
import Solutions from "@/Components/Solutions";
// import Solutions from "@/Components/Solutions"; // Temporarily hidden with its navigation item.
import Stats from "@/Components/Stats";
import Trust from "@/Components/Trust";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { createPageMetadata, ORGANIZATION_JSON_LD, serializeJsonLd } from "@/app/lib/seo";
import { getBranding } from "@/app/lib/branding";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "SEO" });
  return createPageMetadata({ locale, title: t("homeTitle"), description: t("homeDescription"), imageAlt: t("imageAlt") });
}

export default async function HomePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Home");
  const branding = await getBranding();
  const organization = { ...ORGANIZATION_JSON_LD, logo: new URL(branding.darkLogo, "https://www.emarvision.com").href };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(organization) }} />
      <main>
      <Hero></Hero>
      <Stats></Stats>
      {/* <Services></Services> */}
      <div className="purple-fade">
        <Consultation />
        <Solutions />
      </div>
      <HowItWorks></HowItWorks>
      <Categories></Categories>
      <Trust></Trust>
      <Faq></Faq>
      </main>
    </>
  );
}
