import Categories from "@/Components/Categories";
import Consultation from "@/Components/Consultation";
import Faq from "@/Components/Faq";
import Hero from "@/Components/Hero";
import HowItWorks from "@/Components/HowItWorks";
import LanguageSwitcher from "@/Components/LanguageSwitcher";
import Services from "@/Components/Services";
import Solutions from "@/Components/Solutions";
// import Solutions from "@/Components/Solutions"; // Temporarily hidden; restore with its nav item when ready.
import Stats from "@/Components/Stats";
import Trust from "@/Components/Trust";
import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function HomePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Home");

  return (
    <main>
      <Hero></Hero>
      <Stats></Stats>
      {/* <Services></Services> */}
      <div className="purple-fade">
        <Consultation />
        <Solutions></Solutions>
      </div>
      <HowItWorks></HowItWorks>
      <Categories></Categories>
      <Trust></Trust>
      <Faq></Faq>
    </main>
  );
}
