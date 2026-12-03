"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Database } from "lucide-react";

export default function SeedButton() {
  const router = useRouter();
  const [state, setState] = useState("idle"); // idle | loading | done | error

  const handleSeed = async () => {
    setState("loading");
    try {
      const res = await fetch("/api/admin/seed", { method: "POST" });
      if (res.ok) {
        setState("done");
        router.refresh();
      } else {
        const { error } = await res.json();
        alert(error);
        setState("idle");
      }
    } catch {
      setState("error");
    }
  };

  return (
    <button
      onClick={handleSeed}
      disabled={state === "loading" || state === "done"}
      className="inline-flex items-center gap-2 rounded-xl border border-brand/30 bg-brand/15 px-4 py-2 text-sm text-brand-light transition-colors hover:bg-brand/25 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Database size={15} />
      {state === "loading" ? "Seeding…" : state === "done" ? "Seeded!" : "Seed 88 products"}
    </button>
  );
}
