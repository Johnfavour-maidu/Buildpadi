import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { CITIES } from "@/lib/constants";
import { CheckIcon } from "@/components/ui";

export const CITY_COOKIE = "bp_city";

/** The visitor's saved city (from the city picker), if any. */
export async function savedCity() {
  const c = (await cookies()).get(CITY_COOKIE)?.value;
  return c && (CITIES as readonly string[]).includes(c) ? c : undefined;
}

/**
 * City to filter by. An explicit choice in the URL wins (an empty value means "all cities");
 * otherwise the city the visitor picked earlier is used.
 */
export async function effectiveCity(fromUrl: string | undefined) {
  if (fromUrl !== undefined) return fromUrl || undefined;
  return savedCity();
}

/** Navy hero with a big search bar and location picker, used by every store-like page. */
export function StoreHero({
  eyebrow,
  title,
  action,
  placeholder,
  q,
  city,
  hidden = {},
  points,
  extra,
  children,
}: {
  eyebrow: string;
  title: string;
  action: string;
  placeholder: string;
  q?: string;
  city?: string;
  hidden?: Record<string, string | undefined>;
  points: string[];
  extra?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-navy-900 text-white">
      <div
        aria-hidden
        className="anim-drift pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 2px, transparent 2px 28px)" }}
      />
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-leaf-500/25 blur-3xl" />
      <div className="container-bp relative py-10 md:py-14">
        <p className="anim-up eyebrow !text-leaf-500">{eyebrow}</p>
        <h1 className="anim-up delay-1 mt-2 max-w-2xl text-3xl font-bold md:text-4xl">{title}</h1>
        {children && <p className="anim-up delay-1 mt-3 max-w-2xl text-navy-100">{children}</p>}
        <form
          action={action}
          className="anim-up delay-2 mt-6 flex max-w-3xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl shadow-black/20 md:flex-row md:items-center md:rounded-full"
        >
          {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
          <label className="flex min-w-0 flex-1 items-center gap-2 px-3">
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              name="q"
              defaultValue={q}
              placeholder={placeholder}
              aria-label="Search"
              className="min-w-0 flex-1 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </label>
          {extra}
          <label className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 md:w-44">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-leaf-600" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <select
              name="city"
              defaultValue={city ?? ""}
              aria-label="Location"
              className="w-full bg-transparent py-2.5 text-sm text-slate-700 focus:outline-none"
            >
              <option value="">All locations</option>
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button className="btn-primary">Search</button>
        </form>
        <ul className="anim-up delay-3 mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-navy-100">
          {points.map((t) => (
            <li key={t} className="flex items-center gap-1.5">
              <span className="text-leaf-500">
                <CheckIcon />
              </span>{" "}
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Thin strip explaining that listings are samples while the platform is in preview. */
export function SampleNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="border-b border-amber-200 bg-amber-50">
      <p className="container-bp py-2 text-xs text-amber-900 sm:text-sm">
        <span className="font-semibold">Preview:</span>{" "}
        {children ?? "the listings below are samples while we onboard verified businesses. Photos: Unsplash."}
      </p>
    </div>
  );
}

/** Small "Sample" tag for sample profiles and listings. */
export function SampleTag({ className = "" }: { className?: string }) {
  return (
    <span
      title="Sample profile shown while Buildpadi is in preview"
      className={`inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ${className}`}
    >
      Sample
    </span>
  );
}
