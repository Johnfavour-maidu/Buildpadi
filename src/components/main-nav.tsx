"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS, activeGroup } from "./nav-config";

/** Desktop menu: five sections, each with a dropdown. The section you're in stays underlined. */
export function MainNav() {
  const pathname = usePathname();
  const current = activeGroup(pathname);
  return (
    <nav className="hidden items-center gap-1 xl:flex" aria-label="Main">
      {NAV_GROUPS.map((g) => {
        const active = current?.label === g.label;
        return (
          <div key={g.label} className="group relative">
            <Link
              href={g.href}
              aria-current={active ? "page" : undefined}
              className={`nav-link flex items-center gap-1 rounded-full px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors ${active ? "nav-link-active text-navy-900" : "text-slate-600 hover:text-navy-900"}`}
            >
              {g.label}
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 opacity-60 transition group-hover:rotate-180" fill="currentColor" aria-hidden>
                <path d="M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z" />
              </svg>
            </Link>
            <div className="invisible absolute top-full left-1/2 z-50 w-72 -translate-x-1/2 translate-y-2 pt-2 opacity-0 transition duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-navy-900/10">
                {g.links.map((l) => {
                  const here = pathname === l.href;
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      className={`block rounded-xl px-3 py-2.5 transition ${here ? "bg-leaf-50" : "hover:bg-slate-50"}`}
                    >
                      <span className={`block text-sm font-semibold ${here ? "text-leaf-700" : "text-navy-900"}`}>{l.label}</span>
                      <span className="block text-xs text-slate-500">{l.desc}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
