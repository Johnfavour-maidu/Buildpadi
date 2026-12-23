"use client";

import { useState } from "react";
import Link from "next/link";

const LINKS = [
  { href: "/marketplace", label: "Materials" },
  { href: "/group-buys", label: "Group deals" },
  { href: "/leftovers", label: "Leftover materials" },
  { href: "/smart", label: "Smart materials" },
  { href: "/plans", label: "House plans" },
  { href: "/equipment", label: "Rent equipment" },
  { href: "/pros", label: "Find pros" },
  { href: "/jobs", label: "Jobs & bids" },
  { href: "/services", label: "Services" },
  { href: "/estimator", label: "Cost estimator" },
  { href: "/prices", label: "Price tracker" },
  { href: "/abroad", label: "Build from abroad" },
  { href: "/financing", label: "Pay later & financing" },
  { href: "/training", label: "Training & badges" },
  { href: "/projects", label: "My projects" },
  { href: "/dashboard", label: "My account" },
];

export function MobileNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="xl:hidden">
      <button
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-lg p-2 text-navy-900 hover:bg-slate-100"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div className="absolute inset-x-0 top-16 border-b border-slate-200 bg-white shadow-lg">
          <nav className="container-bp flex max-h-[calc(100vh-4rem)] flex-col overflow-y-auto py-3">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-2.5 text-base font-medium text-navy-900"
              >
                {l.label}
              </Link>
            ))}
            {!signedIn && (
              <div className="mt-2 flex gap-3 pb-2">
                <Link href="/login" onClick={() => setOpen(false)} className="btn-outline flex-1">
                  Log in
                </Link>
                <Link href="/signup" onClick={() => setOpen(false)} className="btn-primary flex-1">
                  Join free
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
