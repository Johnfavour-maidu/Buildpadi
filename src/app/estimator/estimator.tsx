"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { estimate, TYPICAL_SIZES, type BuildingType } from "@/lib/estimator";
import { formatNaira } from "@/lib/format";

export function Estimator({
  prices,
  cities,
  initial = {},
}: {
  prices: Record<string, Record<string, number>>;
  cities: string[];
  initial?: { city?: string; type?: BuildingType; area?: number };
}) {
  const [city, setCity] = useState(initial.city && cities.includes(initial.city) ? initial.city : cities[0]);
  const [type, setType] = useState<BuildingType>(initial.type ?? "bungalow");
  const [area, setArea] = useState(initial.area ?? 130);
  const [labour, setLabour] = useState(30);
  const [contingency, setContingency] = useState(10);

  const result = useMemo(
    () => estimate(type, Math.max(20, Math.min(5000, area || 0)), prices[city] ?? {}, labour, contingency),
    [type, area, city, labour, contingency, prices],
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
      <div className="card space-y-5 p-5 lg:self-start">
        <div>
          <p className="label">Start from a typical size</p>
          <div className="flex flex-wrap gap-2">
            {TYPICAL_SIZES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setType(s.type);
                  setArea(s.area);
                }}
                className={type === s.type && area === s.area ? "chip-active !px-3 !py-1.5 !text-xs" : "chip !px-3 !py-1.5 !text-xs"}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="type">Building type</label>
          <select id="type" value={type} onChange={(e) => setType(e.target.value as BuildingType)} className="input">
            <option value="bungalow">Bungalow (one floor)</option>
            <option value="duplex">Duplex (two floors)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="area">Total floor area (m²)</label>
          <input id="area" type="number" min={20} max={5000} value={area} onChange={(e) => setArea(Number(e.target.value))} className="input" />
          <p className="mt-1 text-xs text-slate-500">For a duplex, add both floors together.</p>
        </div>
        <div>
          <label className="label" htmlFor="city">City prices</label>
          <select id="city" value={city} onChange={(e) => setCity(e.target.value)} className="input">
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="labour">Labour (%)</label>
            <input id="labour" type="number" min={0} max={100} value={labour} onChange={(e) => setLabour(Number(e.target.value))} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="contingency">Contingency (%)</label>
            <input id="contingency" type="number" min={0} max={50} value={contingency} onChange={(e) => setContingency(Number(e.target.value))} className="input" />
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div className="rounded-2xl bg-navy-900 p-6 text-white">
          <p className="text-sm text-navy-100">Estimated cost to build the structure</p>
          <p className="mt-1 text-4xl font-bold">{formatNaira(result.total)}</p>
          <p className="mt-2 text-sm text-navy-100">
            {formatNaira(result.materials)} materials · {formatNaira(result.labour)} labour · {formatNaira(result.contingency)} contingency
          </p>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Material</th>
                <th className="px-4 py-3 text-right font-semibold">Quantity</th>
                <th className="px-4 py-3 text-right font-semibold">Unit price</th>
                <th className="px-4 py-3 text-right font-semibold">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.lines.map((l) => (
                <tr key={l.key}>
                  <td className="px-4 py-3 text-navy-900">{l.label}</td>
                  <td className="px-4 py-3 text-right">{l.quantity.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{l.unitPrice ? formatNaira(l.unitPrice) : "—"}</td>
                  <td className="px-4 py-3 text-right font-medium">{l.unitPrice ? formatNaira(l.total) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {result.missing.length > 0 && (
          <p className="text-sm text-amber-700">No price recorded in {city} yet for: {result.missing.join(", ")}.</p>
        )}

        <div className="card p-5 text-sm leading-relaxed text-slate-600">
          <p className="font-semibold text-navy-900">What this covers</p>
          <p className="mt-1">
            Blockwork, concrete, reinforcement and roofing sheets for a typical sandcrete-block building, using
            this week&apos;s prices from the price tracker. It does <strong>not</strong> include finishing (tiles,
            doors, windows, POP, paint), plumbing and electrical fittings, land, approvals or roof timber.
          </p>
          <p className="mt-2">
            It&apos;s a rough first guess for planning. Ask a quantity surveyor to price your actual drawings
            before you commit money.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/marketplace" className="btn-primary">Buy these materials</Link>
            <Link href="/pros?trade=quantity-surveyor" className="btn-outline">Find a quantity surveyor</Link>
            <Link href="/jobs/new" className="btn-outline">Get contractor bids</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
