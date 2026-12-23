"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

export default function SearchInput({ placeholder = "Search…", className = "" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") ?? "");
  const [pending, startTransition] = useTransition();

  const apply = (v) => {
    const params = new URLSearchParams(searchParams.toString());
    if (v) {
      params.set("q", v);
    } else {
      params.delete("q");
    }
    params.delete("page");
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  };

  return (
    <div className={`relative ${className}`}>
      <Search size={14} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-white/30" />
      <input
        type="text"
        aria-label={placeholder}
        value={value}
        onChange={(e) => { setValue(e.target.value); apply(e.target.value); }}
        placeholder={placeholder}
        className={`h-9 w-full rounded-xl border border-white/10 bg-white/5 ps-9 pe-8 text-sm text-white placeholder-white/30 transition-colors focus:border-brand/50 focus:bg-white/[0.07] ${
          pending ? "opacity-60" : ""
        }`}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => { setValue(""); apply(""); }}
          className="absolute end-2.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}
