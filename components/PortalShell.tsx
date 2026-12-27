"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, PanelLeftClose, PanelLeftOpen, ChevronRight } from "lucide-react";
import { nav, type Role } from "@/lib/nav";

export default function PortalShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [small, setSmall] = useState(false);
  const current = nav[role].find(([slug]) => path === `/${role}/${slug}`);
  const hide = small ? "lg:hidden" : "";

  return (
    <div className="flex flex-1">
      {open && <button aria-label="Close menu" className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-line bg-white transition-transform lg:sticky lg:top-0 lg:h-dvh lg:visible lg:translate-x-0 ${small ? "lg:w-20" : ""} ${open ? "" : "invisible -translate-x-full"}`}>
        <div className="flex items-center gap-3 border-b border-line p-4">
          <Image src="/logo.png" alt="Maktab-e-Sufah" width={44} height={44} className="rounded-full" />
          <span className={`font-bold text-primary ${hide}`}>Maktab-e-Sufah</span>
          <button className="ml-auto lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X size={20} /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          {nav[role].map(([slug, label, Icon]) => {
            const active = current?.[0] === slug;
            return (
              <Link key={slug} href={`/${role}/${slug}`} title={label} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-4 py-2.5 ${active ? "bg-primary text-white" : "hover:bg-accent-soft"}`}>
                <Icon size={20} className="shrink-0" /><span className={small ? "lg:sr-only" : ""}>{label}</span>
              </Link>
            );
          })}
        </nav>
        <button className="border-t border-line p-4 text-left text-error" onClick={async () => { await fetch("/api/session", { method: "DELETE" }); location.assign("/login"); }}>
          <span className={hide}>Log out</span><span className={small ? "hidden lg:inline" : "hidden"}>Exit</span>
        </button>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 p-4">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
          <button className="hidden lg:block" aria-label={small ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSmall(!small)}>
            {small ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted">
            <Link href={`/${role}/dashboard`}>Home</Link><ChevronRight size={14} /><span className="font-semibold text-ink">{current?.[1]}</span>
          </nav>
        </header>
        <main className="p-4 pt-0">{children}</main>
      </div>
    </div>
  );
}
