"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import Sidebar from "./Sidebar";
import ThemeToggle from "@/Components/ThemeToggle";

export default function AdminShell({ user, newInquiries, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-[#090710]">
      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-white/10 bg-[#1D1929] px-4 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="text-white/60 hover:text-white"
        >
          <Menu size={22} />
        </button>
        <Link href="/admin">
          <Image
            src="/assets/logo.svg"
            alt="Emarvision"
            width={100}
            height={18}
            className="h-4 w-auto"
          />
        </Link>
      </header>

      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar wrapper */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transition-transform duration-300 lg:relative lg:z-auto lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar
          user={user}
          newInquiries={newInquiries}
          onClose={() => setOpen(false)}
        />
      </div>

      {/* Page content */}
      <main className="admin-content relative flex-1 overflow-y-auto pt-14 lg:pt-0">
        <header className="admin-topbar flex h-14 items-center justify-end border-b border-white/10 bg-[#1D1929] px-5 lg:px-8">
          <ThemeToggle />
        </header>
        {children}
      </main>
    </div>
  );
}
