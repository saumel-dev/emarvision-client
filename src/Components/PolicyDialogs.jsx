"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const links = [["terms", "Terms & Conditions"], ["privacy", "Privacy"], ["refund", "Refund policy"], ["rights", "Client Rights"]];

export default function PolicyDialogs() {
  const t = useTranslations("Footer");
  const [policies, setPolicies] = useState([]);
  const [active, setActive] = useState(null);
  const [policyStatus, setPolicyStatus] = useState("loading");
  const dialogRef = useRef(null);
  const openerRef = useRef(null);

  const fetchPolicies = useCallback(async () => {
    setPolicyStatus("loading");
    try {
      const response = await fetch("/api/policies", { cache: "no-store" });
      if (!response.ok) throw new Error("Policy request failed");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid policy response");
      setPolicies(data);
      setPolicyStatus("ready");
    } catch {
      setPolicies([]);
      setPolicyStatus("error");
    }
  }, []);
  useEffect(() => { queueMicrotask(() => void fetchPolicies()); }, [fetchPolicies]);
  useEffect(() => {
    const onOpenPolicy = (event) => {
      const { slug, opener } = event.detail ?? {};
      if (!links.some(([policySlug]) => policySlug === slug)) return;
      openerRef.current = opener ?? document.activeElement;
      setActive(slug);
      if (policyStatus === "error") void fetchPolicies();
    };
    window.addEventListener("open-policy-dialog", onOpenPolicy);
    return () => window.removeEventListener("open-policy-dialog", onOpenPolicy);
  }, [fetchPolicies, policyStatus]);
  const policy = policies.find((item) => item.slug === active);
  const hasSections = Array.isArray(policy?.sections) && policy.sections.length > 0;
  useEffect(() => {
    if (active && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [active]);
  const close = () => { dialogRef.current?.close(); setActive(null); };

  return <>
    <dialog ref={dialogRef} aria-labelledby="policy-title" onClose={() => { setActive(null); openerRef.current?.focus?.(); }} onClick={(event) => { if (event.target === dialogRef.current) close(); }} className="policy-dialog">
      {hasSections ? <>
        <header className="policy-dialog-header"><div className="policy-heading-group"><p className="policy-eyebrow">Emarvision</p><h2 id="policy-title" className="policy-title">{policy.title}</h2><p className="policy-intro">Last updated {policy.lastUpdated ? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(policy.lastUpdated)) : "—"}</p></div><button type="button" autoFocus aria-label={t("closePolicy")} onClick={close} className="policy-close">×</button></header>
        <div className="policy-dialog-body"><div className="policy-sections">{policy.sections.map((section, index) => <section key={`${index}-${section.title}`} className="policy-section"><span className="policy-section-number">{String(index + 1).padStart(2, "0")}</span><div><h3>{section.title}</h3>{section.clauses.map((clause, clauseIndex) => <p key={clauseIndex}>{clause}</p>)}</div></section>)}</div></div>
      </> : <div className="policy-dialog-body" aria-live="polite"><h2 id="policy-title" className="policy-title">{policyStatus === "loading" ? t("policyLoading") : t("policyUnavailable")}</h2>{policyStatus !== "loading" && <button type="button" autoFocus onClick={() => void fetchPolicies()} className="mt-5 underline underline-offset-4">{t("retryPolicy")}</button>}</div>}
    </dialog>
    <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:justify-self-end lg:gap-x-6">{links.map(([slug, label]) => <li key={slug}><button type="button" onClick={(event) => window.dispatchEvent(new CustomEvent("open-policy-dialog", { detail: { slug, opener: event.currentTarget } }))} className="transition-colors hover:text-white">{label}</button></li>)}</ul>
  </>;
}
