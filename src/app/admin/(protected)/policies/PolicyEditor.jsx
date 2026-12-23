"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { adminUiError, confirmAdminRemoval } from "@/app/lib/adminUiErrors";

const input = "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-brand/60 focus:outline-none";

export default function PolicyEditor() {
  const [policies, setPolicies] = useState([]);
  const [slug, setSlug] = useState("");
  const [draft, setDraft] = useState(null);
  const [status, setStatus] = useState("Loading policies…");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const response = await fetch("/api/admin/policies", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(adminUiError(response.status, data, "Unable to load policies. Please try again."));
    setPolicies(data);
    if (!slug && data[0]) {
      setSlug(data[0].slug);
      setDraft(data[0]);
    } else if (slug) {
      setDraft(data.find((item) => item.slug === slug) ?? data[0] ?? null);
    }
    setStatus("");
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { load().catch(() => setStatus("Unable to load policies. Please try again.")); }, []);

  const retryLoad = () => {
    setStatus("Loading policies…");
    load().catch(() => setStatus("Unable to load policies. Please try again."));
  };

  const select = (value) => {
    setSlug(value);
    setDraft(policies.find((item) => item.slug === value) ?? null);
  };

  const updateSection = (index, changes) => setDraft((current) => ({
    ...current,
    sections: current.sections.map((section, sectionIndex) => sectionIndex === index ? { ...section, ...changes } : section),
  }));

  const save = async () => {
    if (!draft.title.trim() || draft.title.length > 2000) {
      setStatus("Policy title is required and may be up to 2000 characters.");
      return;
    }
    if (draft.sections.length > 100 || draft.sections.some((section) => !section.title.trim() || section.title.length > 1000 || section.clauses.some((clause) => typeof clause !== "string" || clause.length > 12000))) {
      setStatus("Check section titles and clauses. Their limits are 1000 and 12000 characters.");
      return;
    }
    setSaving(true);
    setStatus("Saving…");
    try {
      const response = await fetch("/api/admin/policies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus(adminUiError(response.status, data, "Could not save policy. Please try again."));
        return;
      }
      setDraft(data);
      setPolicies((items) => items.map((item) => item.slug === data.slug ? data : item));
      setStatus(`Saved · ${new Date(data.lastUpdated).toLocaleString()}`);
    } catch {
      setStatus("Could not save policy. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!draft) {
    const loadFailed = status.startsWith("Unable to load");
    return (
      <div className="space-y-3">
        <p className="text-sm text-white/50">{policies.length === 0 && !status ? "No policies are configured yet." : status || "Loading policies…"}</p>
        {loadFailed && <button type="button" onClick={retryLoad} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5">আবার চেষ্টা</button>}
      </div>
    );
  }

  return (
    <div className="space-y-5" onClickCapture={confirmAdminRemoval}>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#1D1929] p-4">
        <select value={slug} onChange={(event) => select(event.target.value)} className={`${input} max-w-sm`} aria-label="Select policy">
          {policies.map((policy) => <option key={policy._id} value={policy.slug}>{policy.title}</option>)}
        </select>
        <span className="text-xs text-white/40">Last updated: {draft.lastUpdated ? new Date(draft.lastUpdated).toLocaleString() : "—"} · v{draft.version}</span>
        <button type="button" onClick={save} disabled={saving} className="ms-auto rounded-xl bg-brand px-5 py-3 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Saving…" : "Save policy"}</button>
      </div>
      {status && <p role="status" className={`text-sm ${status.startsWith("Could not") || status.startsWith("Invalid") || status.startsWith("অনুমতি") || status.startsWith("আবার") ? "text-red-300" : "text-brand-light"}`}>{status}</p>}
      <label className="block space-y-2 text-sm text-white/60">Policy title<input required maxLength={2000} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={input} /></label>
      {draft.sections.length === 0 && <p className="rounded-xl border border-dashed border-white/15 p-5 text-sm text-white/40">No policy sections yet. Add a section to begin.</p>}
      {draft.sections.map((section, index) => (
        <section key={`${index}-${section.title}`} className="space-y-3 rounded-2xl border border-white/10 bg-[#1D1929] p-5">
          <div className="flex gap-3">
            <span className="pt-3 font-mono text-xs text-brand-light">{String(index + 1).padStart(2, "0")}</span>
            <input aria-label="Section title" required maxLength={1000} value={section.title} onChange={(event) => updateSection(index, { title: event.target.value })} className={input} />
            <button type="button" aria-label="Move section up" disabled={index === 0} onClick={() => { const sections = [...draft.sections]; [sections[index - 1], sections[index]] = [sections[index], sections[index - 1]]; setDraft({ ...draft, sections }); }} className="px-2 text-white/50 disabled:opacity-25">↑</button>
            <button type="button" aria-label="Move section down" disabled={index === draft.sections.length - 1} onClick={() => { const sections = [...draft.sections]; [sections[index + 1], sections[index]] = [sections[index], sections[index + 1]]; setDraft({ ...draft, sections }); }} className="px-2 text-white/50 disabled:opacity-25">↓</button>
            <button type="button" aria-label="Remove section" onClick={() => setDraft({ ...draft, sections: draft.sections.filter((_, itemIndex) => itemIndex !== index) })} className="px-2 text-white/40 hover:text-red-400"><Trash2 size={17} /></button>
          </div>
          {section.clauses.length === 0 && <p className="text-xs text-white/40">No clauses yet.</p>}
          {section.clauses.map((clause, clauseIndex) => (
            <div key={clauseIndex} className="flex items-start gap-2">
              <textarea aria-label={`Clause ${clauseIndex + 1}`} maxLength={12000} rows={Math.min(8, Math.max(2, Math.ceil(clause.length / 110)))} value={clause} onChange={(event) => updateSection(index, { clauses: section.clauses.map((item, itemIndex) => itemIndex === clauseIndex ? event.target.value : item) })} className={`${input} resize-y`} />
              <button type="button" aria-label="Move clause up" disabled={clauseIndex === 0} onClick={() => { const clauses = [...section.clauses]; [clauses[clauseIndex - 1], clauses[clauseIndex]] = [clauses[clauseIndex], clauses[clauseIndex - 1]]; updateSection(index, { clauses }); }} className="pt-3 text-white/50 disabled:opacity-25">↑</button>
              <button type="button" aria-label="Move clause down" disabled={clauseIndex === section.clauses.length - 1} onClick={() => { const clauses = [...section.clauses]; [clauses[clauseIndex + 1], clauses[clauseIndex]] = [clauses[clauseIndex], clauses[clauseIndex + 1]]; updateSection(index, { clauses }); }} className="pt-3 text-white/50 disabled:opacity-25">↓</button>
              <button type="button" aria-label="Remove clause" onClick={() => updateSection(index, { clauses: section.clauses.filter((_, itemIndex) => itemIndex !== clauseIndex) })} className="pt-3 text-white/40 hover:text-red-400"><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" onClick={() => updateSection(index, { clauses: [...section.clauses, ""] })} className="inline-flex items-center gap-2 text-xs text-brand-light"><Plus size={15} />Add clause</button>
        </section>
      ))}
      <button type="button" disabled={draft.sections.length >= 100} onClick={() => setDraft({ ...draft, sections: [...draft.sections, { title: "New section", clauses: [""] }] })} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"><Plus size={16} />Add section</button>
    </div>
  );
}
