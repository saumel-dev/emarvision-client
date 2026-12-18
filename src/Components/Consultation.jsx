"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

// Each step reads its text from messages: steps.<key>.title and steps.<key>.description
const steps = [
  { key: "share", icon: "/assets/sms.svg" },
  { key: "recommend", icon: "/assets/list.svg" },
  { key: "forward", icon: "/assets/rocket.svg" },
];

// The dotted arrow for the white button. The SVG is used as a mask,
// so it always takes the brand color, whatever color the file itself has.
// It mirrors itself in right-to-left languages.
function DotIconBrand() {
  const mask = "url(/assets/dot-btn.svg)";
  return (
    <span
      aria-hidden="true"
      className="block size-5 shrink-0 bg-brand rtl:-scale-x-100"
      style={{
        maskImage: mask,
        WebkitMaskImage: mask,
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        maskSize: "contain",
        WebkitMaskSize: "contain",
      }}
    />
  );
}

export default function Consultation() {
  const t = useTranslations("Consultation");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  useEffect(() => { fetch("/api/company").then((r) => r.json()).then((c) => setWhatsappUrl(c.whatsapp ? `https://wa.me/${c.whatsapp.replace(/\D/g, "")}` : "")).catch(() => {}); }, []);

  return (
    // No background here: the purple gradient comes from the wrapper in page.js
    <section className="px-5 pt-8 lg:px-10 lg:pt-[100px] xl:px-20">
      <div className="mx-auto max-w-[1284px]">
        {/* Top row: heading + description on the left, short text + button on the right */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div className="max-w-[560px]">
            <h2 className="heading-tracking font-heading text-[32px] leading-9 font-normal text-white lg:text-5xl lg:leading-[56px]">
              {t("heading")}
            </h2>
            <p className="mt-4 text-base leading-[26px] text-white/70 lg:text-lg">
              {t("description")}
            </p>
          </div>

          <div className="mt-8 lg:mt-0 lg:w-[316px] lg:shrink-0">
            <p className="text-xl leading-7 text-white lg:leading-[1.4]">
              <span className="block">{t("sideLine1")}</span>
              <span className="block">{t("sideLine2")}</span>
            </p>

            {/* Scrolls down to the contact form in the footer */}
            {whatsappUrl && <a
              href={whatsappUrl}
              className="mt-8 inline-flex h-12 items-center justify-center gap-3 rounded-[48px] bg-white px-7 text-base leading-[26px] text-brand uppercase transition hover:bg-white/90"
            >
              {t("button")}
              <DotIconBrand />
            </a>}
          </div>
        </div>

        {/* Steps stay on the purple brand surface at every breakpoint; desktop switches to columns. */}
        <ul data-surface="brand" className="mt-10 flex flex-col gap-8 rounded-xl bg-brand px-5 py-8 lg:mt-[60px] lg:grid lg:grid-cols-3 lg:gap-8 lg:px-10 lg:pt-16 lg:pb-22 xl:gap-x-[14.1%] xl:px-[10.3%]">
          {steps.map((step) => (
            <li
              key={step.key}
              className="border-0 p-5 lg:p-0"
            >
              <Image
                src={step.icon}
                alt=""
                width={96}
                height={72}
                aria-hidden="true"
                style={{ width: "auto", height: "72px" }}
              />
              <h3 className="mt-6 font-heading text-2xl leading-[30px] font-bold text-white lg:mt-4 lg:leading-[1.3]">
                {t(`steps.${step.key}.title`)}
              </h3>
              <p className="mt-4 text-base leading-6 text-white/70">
                {t(`steps.${step.key}.description`)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
