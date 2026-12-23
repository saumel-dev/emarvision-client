import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function ApplyNotFound() {
  const t = await getTranslations("PublicStatus");
  return <main className="min-h-[70vh] px-5 py-32 text-center text-white"><section className="mx-auto max-w-xl rounded-3xl border border-current/10 bg-white/5 p-8"><h1 className="text-3xl font-heading">{t("applicationsNotOpen")}</h1><p className="mt-5 opacity-70">{t("applicationUnavailable")}</p><Link href="/services" className="mt-7 inline-flex rounded-full bg-brand px-6 py-3 text-white">{t("backToServices")}</Link></section></main>;
}
