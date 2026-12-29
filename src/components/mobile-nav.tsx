"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS, activeGroup } from "./nav-config";

export function MobileNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = activeGroup(pathname);
  const [expanded, setExpanded] = useState<string | null>(current?.label ?? null);
  return (
    <div className="flex items-center gap-2 lg:hidden">
      <button
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-full p-2 text-navy-900 transition hover:bg-slate-100 active:scale-90"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div className="anim-down absolute inset-x-0 top-16 border-b border-slate-200 bg-white shadow-lg">
          <nav className="container-bp flex max-h-[calc(100vh-4rem)] flex-col overflow-y-auto py-3">
            {NAV_GROUPS.map((g) => {
              const active = current?.label === g.label;
              const isOpen = expanded === g.label;
              return (
                <div key={g.label} className="border-b border-slate-100 last:border-0">
                  <button
                    onClick={() => setExpanded(isOpen ? null : g.label)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-semibold text-navy-900"
                  >
                    <span className={active ? "underline decoration-leaf-500 decoration-[3px] underline-offset-8" : ""}>{g.label}</span>
                    <svg viewBox="0 0 20 20" className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} fill="currentColor" aria-hidden>
                      <path d="M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="mb-2 grid gap-1">
                      {g.links.map((l) => (
                        <Link
                          key={l.href}
                          href={l.href}
                          onClick={() => setOpen(false)}
                          className={`rounded-xl px-3 py-2 text-sm ${pathname === l.href ? "bg-leaf-50 font-semibold text-leaf-700" : "text-slate-700"}`}
                        >
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <Link href="/app" onClick={() => setOpen(false)} className="py-3 text-base font-semibold text-navy-900">
              Get the app
            </Link>
            <Link href={signedIn ? "/dashboard" : "/login"} onClick={() => setOpen(false)} className="py-3 text-base font-semibold text-navy-900">
              {signedIn ? "My account" : "Log in"}
            </Link>
            {!signedIn && (
              <Link href="/signup" onClick={() => setOpen(false)} className="btn-primary mt-1 mb-2">
                Join free
              </Link>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
