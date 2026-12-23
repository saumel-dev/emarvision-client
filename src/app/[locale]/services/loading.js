import { useTranslations } from "next-intl";

export default function ServiceLoading() {
  const t = useTranslations("PublicStatus");

  return (
    <main aria-busy="true" className="flex min-h-[60vh] items-center justify-center px-6 py-16">
      <div className="flex items-center gap-3" role="status">
        <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent" />
        <span>{t("loading")}</span>
      </div>
    </main>
  );
}
