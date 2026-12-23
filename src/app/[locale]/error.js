"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export default function PublicError({ retry }) {
  const t = useTranslations("PublicStatus");

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center" role="alert">
      <h1 className="text-3xl font-bold">{t("errorTitle")}</h1>
      <p className="mt-3 max-w-lg text-muted-foreground">{t("errorDescription")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors duration-300 hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light active:scale-[0.97] motion-reduce:transition-none sm:w-auto" onClick={() => retry()} type="button">
          {t("retry")}
        </button>
        <Link className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors duration-300 hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light active:scale-[0.97] motion-reduce:transition-none sm:w-auto" href="/">
          {t("home")}
        </Link>
      </div>
    </main>
  );
}
