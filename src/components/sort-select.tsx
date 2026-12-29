"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** A "Sort by" dropdown that updates the page as soon as a choice is made. */
export function SortSelect({
  options,
  name = "sort",
  label = "Sort by",
}: {
  options: { value: string; label: string }[];
  name?: string;
  label?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get(name) ?? "";
  return (
    <label className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-2 pl-4 text-sm shadow-sm transition hover:border-leaf-500">
      <span className="text-slate-500">{label}</span>
      <select
        value={current}
        onChange={(e) => {
          const p = new URLSearchParams(params.toString());
          if (e.target.value) p.set(name, e.target.value);
          else p.delete(name);
          router.push(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
        }}
        className="cursor-pointer rounded-full bg-transparent py-1.5 pr-1 font-semibold text-navy-900 focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A filter dropdown (e.g. location) that applies immediately. */
export function FilterSelect({
  name,
  label,
  options,
  allLabel,
  current,
}: {
  name: string;
  label: string;
  options: string[];
  allLabel: string;
  /** The value in effect now (may come from a saved preference rather than the URL). */
  current?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <label className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-2 pl-4 text-sm shadow-sm transition hover:border-leaf-500">
      <span className="text-slate-500">{label}</span>
      <select
        value={current ?? params.get(name) ?? ""}
        onChange={(e) => {
          const p = new URLSearchParams(params.toString());
          p.set(name, e.target.value);
          router.push(`${pathname}?${p}`, { scroll: false });
        }}
        className="cursor-pointer rounded-full bg-transparent py-1.5 pr-1 font-semibold text-navy-900 focus:outline-none"
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
