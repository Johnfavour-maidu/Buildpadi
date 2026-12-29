"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CITIES } from "@/lib/constants";

/** Lets visitors pick their city once. Prices, materials and pros then match where they live. */
export function CityPicker({ current, tone = "dark" }: { current?: string; tone?: "dark" | "light" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const dark = tone === "dark";
  return (
    <label
      className={`inline-flex items-center gap-2 rounded-full border py-1 pr-2 pl-3 text-sm transition ${dark ? "border-white/20 bg-white/10 text-white hover:border-leaf-500" : "border-slate-200 bg-white text-navy-900 shadow-sm hover:border-leaf-500"} ${pending ? "opacity-60" : ""}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-leaf-500" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      <span className={dark ? "text-navy-100" : "text-slate-500"}>Your city</span>
      <select
        value={current ?? ""}
        onChange={(e) => {
          const v = e.target.value;
          document.cookie = `bp_city=${encodeURIComponent(v)}; path=/; max-age=${v ? 60 * 60 * 24 * 365 : 0}; samesite=lax`;
          start(() => router.refresh());
        }}
        className={`cursor-pointer rounded-full bg-transparent py-1 font-semibold focus:outline-none ${dark ? "text-white [&>option]:text-navy-900" : "text-navy-900"}`}
        aria-label="Your city"
      >
        <option value="">Choose…</option>
        {CITIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
}
