"use client";
import { useEffect, useState } from "react";
import Image from "next/image";

const defaults = { lightLogo: "/assets/logo_dark.svg", darkLogo: "/assets/logo.svg" };
export default function BrandingForm() {
  const [logos, setLogos] = useState(defaults); const [message, setMessage] = useState("");
  async function load() { try { const r=await fetch("/api/admin/branding",{cache:"no-store"}); const d=await r.json(); if(r.ok)setLogos(d); } catch {} }
  useEffect(()=>{ const timer=setTimeout(load,0); return ()=>clearTimeout(timer); },[]);
  async function upload(theme,file) { setMessage(""); const form=new FormData();form.set("theme",theme);form.set("file",file);try{const r=await fetch("/api/admin/branding",{method:"PUT",body:form});const d=await r.json();if(!r.ok)throw Error(d.error);setLogos(x=>({...x,[theme+"Logo"]:d.url}));setMessage("Logo saved.");}catch(e){setMessage(e.message||"Upload failed.");} }
  async function reset(theme) { try { const r=await fetch(`/api/admin/branding?theme=${theme}`,{method:"DELETE"});const d=await r.json();if(!r.ok)throw Error(d.error);setLogos(x=>({...x,[theme+"Logo"]:d.url}));setMessage("Default logo restored.");}catch(e){setMessage(e.message||"Could not restore logo.");} }
  return <div className="space-y-7">{[["dark","Dark theme", "Shown on dark backgrounds."],["light","Light theme","Shown on light backgrounds."]].map(([theme,label,hint])=><section key={theme} className="space-y-3"><h2 className="font-medium text-white">{label}</h2><p className="text-sm text-white/60">{hint}</p><div className="flex min-h-24 items-center justify-center rounded-xl bg-white p-5"><Image src={logos[theme+"Logo"]} alt={`${label} logo preview`} width={276} height={48} className="max-h-14 max-w-full object-contain" /></div><div className="flex flex-wrap gap-3"><label className="cursor-pointer rounded-lg bg-brand px-4 py-2 text-sm text-white">Upload PNG/WebP (max 2 MB)<input type="file" accept="image/png,image/webp" className="sr-only" onChange={e=>e.target.files?.[0]&&upload(theme,e.target.files[0])}/></label><button type="button" onClick={()=>reset(theme)} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-white">Restore default</button></div></section>)}{message&&<p role="status" className="text-sm text-white/70">{message}</p>}</div>;
}
