"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const links = [["terms", "Terms & Conditions"], ["privacy", "Privacy"], ["refund", "Refund policy"], ["rights", "Client Rights"]];

export default function PolicyDialogs() {
  const t = useTranslations("Footer");
  const [policies, setPolicies] = useState([]);
  const [active, setActive] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => { fetch("/api/policies", { cache: "no-store" }).then((response) => response.json()).then(setPolicies).catch(() => {}); }, []);
  useEffect(() => { if (active) dialogRef.current?.showModal(); }, [active]);
  const close = () => { dialogRef.current?.close(); setActive(null); };
  const policy = policies.find((item) => item.slug === active);

  return <>
    <dialog ref={dialogRef} aria-labelledby="policy-title" onClose={() => setActive(null)} onClick={(event) => { if (event.target === dialogRef.current) close(); }} className="policy-dialog">
      {policy && <>
        <header className="policy-dialog-header"><div className="policy-heading-group"><p className="policy-eyebrow">Emarvision</p><h2 id="policy-title" className="policy-title">{policy.title}</h2><p className="policy-intro">Last updated {policy.lastUpdated ? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(policy.lastUpdated)) : "—"}</p></div><button type="button" autoFocus aria-label={t("closePolicy")} onClick={close} className="policy-close">×</button></header>
        <div className="policy-dialog-body"><div className="policy-sections">{policy.sections.map((section, index) => <section key={`${index}-${section.title}`} className="policy-section"><span className="policy-section-number">{String(index + 1).padStart(2, "0")}</span><div><h3>{section.title}</h3>{section.clauses.map((clause, clauseIndex) => <p key={clauseIndex}>{clause}</p>)}</div></section>)}</div></div>
      </>}
    </dialog>
    <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:justify-self-end lg:gap-x-6">{links.map(([slug, label]) => <li key={slug}><button type="button" onClick={() => setActive(slug)} className="transition-colors hover:text-white">{label}</button></li>)}</ul>
  </>;
}
