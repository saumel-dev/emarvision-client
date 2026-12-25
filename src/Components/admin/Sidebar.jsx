"use client";

import { usePathname, useRouter } from "next/navigation";
import BrandLogo from "@/Components/BrandLogo";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  FileText,
  MessageSquare,
  Users,
  LogOut,
  ChevronRight,
  Settings,
  X,
  BriefcaseBusiness,
  ClipboardList,
  ShieldCheck,
  ScrollText,
} from "lucide-react";
import { signOut } from "@/app/lib/auth-client";

function NavItem({ href, label, Icon, exact, badge, onClose }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname.startsWith(href);

  return (
    <Link
      href={href}
      onClick={onClose}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
        active
          ? "bg-brand/20 text-brand-light border border-brand/25"
          : "text-white/60 hover:bg-white/5 hover:text-white border border-transparent"
      }`}
    >
      <Icon
        size={17}
        className={`shrink-0 ${active ? "text-brand-light" : "text-white/50 group-hover:text-white"}`}
      />
      <span className="flex-1">{label}</span>
      {badge > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-500 px-1.5 text-[10px] font-semibold text-white leading-none">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
      {active && !badge && <ChevronRight size={14} className="text-brand-light/60" />}
    </Link>
  );
}

export default function Sidebar({ user, newInquiries = 0, onClose, logos }) {
  const router = useRouter();

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/admin/clients", label: "Clients", icon: Users },
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/services", label: "Services", icon: BriefcaseBusiness },
    { href: "/admin/applications", label: "Applications", icon: ClipboardList },
    { href: "/admin/policies", label: "Policies", icon: FileText },
    { href: "/admin/inquiries", label: "Inquiries", icon: MessageSquare, badge: newInquiries },
    { href: "/admin/users", label: "Admin users", icon: ShieldCheck },
    { href: "/admin/audit-logs", label: "Audit log", icon: ScrollText },
    { href: "/admin/settings/company", label: "Settings", icon: Settings },
  ];

  const handleLogout = async () => {
    await signOut();
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <aside className="flex h-screen w-[220px] shrink-0 flex-col border-r border-white/10 bg-[#1D1929]">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link href="/admin" onClick={onClose}>
          <BrandLogo className="h-8 w-auto" logos={logos} />
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="lg:hidden text-white/50 hover:text-white"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-medium uppercase tracking-widest text-white/30">
          Navigation
        </p>
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.href}>
              <NavItem
                href={item.href}
                label={item.label}
                Icon={item.icon}
                exact={item.exact}
                badge={item.badge}
                onClose={onClose}
              />
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer: user + logout */}
      <div className="border-t border-white/10 px-3 py-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand/30 text-xs font-medium text-brand-light">
            {user?.name?.[0]?.toUpperCase() ?? "A"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-white">{user?.name ?? "Admin"}</p>
            <p className="truncate text-xs text-white/40">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/50 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut size={17} className="shrink-0" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
