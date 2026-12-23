import Link from "next/link";
import { useTranslations } from "next-intl";

export default function NotFound() {
  const t = useTranslations("PublicStatus");

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-semibold tracking-[0.2em] text-brand">404</p>
      <h1 className="mt-4 text-3xl font-bold">{t("notFoundTitle")}</h1>
      <p className="mt-3 max-w-lg text-muted-foreground">{t("notFoundDescription")}</p>
      <Link className="mt-8 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors duration-300 hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light active:scale-[0.97] motion-reduce:transition-none sm:w-auto" href="/">
        {t("home")}
      </Link>
    </main>
  );
}
