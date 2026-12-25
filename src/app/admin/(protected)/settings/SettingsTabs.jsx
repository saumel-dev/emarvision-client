import Link from "next/link";

const tabs = [
  ["/admin/settings/company", "Company"],
  ["/admin/settings/branding", "Branding"],
  ["/admin/settings/security", "Security"],
];

export default function SettingsTabs({ active }) {
  return (
    <nav aria-label="Settings" className="mb-6 flex gap-2 border-b border-white/10">
      {tabs.map(([href, label]) => (
        <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
          className={`border-b-2 px-4 py-3 text-sm ${active === href ? "border-brand text-white" : "border-transparent text-white/50 hover:text-white"}`}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
