"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { TYPICAL_SIZES, estimate, type BuildingType } from "@/lib/estimator";
import { formatNaira } from "@/lib/format";

/** A quick "what will it roughly cost?" widget for the homepage. */
export function MiniEstimator({ prices, city }: { prices: Record<string, number>; city: string }) {
  const [preset, setPreset] = useState(1);
  const [type, setType] = useState<BuildingType>(TYPICAL_SIZES[1].type);
  const [area, setArea] = useState(TYPICAL_SIZES[1].area);
  const result = useMemo(() => estimate(type, area, prices, 35, 10), [type, area, prices]);
  const low = Math.round((result.total * 0.9) / 100000) * 100000;
  const high = Math.round((result.total * 1.15) / 100000) * 100000;
  const hasPrices = Object.keys(prices).length > 0;

  return (
    <div className="grid gap-6 rounded-3xl border-2 border-leaf-500/40 bg-white p-6 shadow-lg shadow-leaf-500/10 md:grid-cols-[1.1fr_1fr] md:p-8">
      <div>
        <p className="text-sm font-semibold text-navy-900">What are you building?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TYPICAL_SIZES.map((s, i) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                setPreset(i);
                setType(s.type);
                setArea(s.area);
              }}
              className={preset === i ? "chip-active !px-3 !py-1.5 !text-xs" : "chip !px-3 !py-1.5 !text-xs"}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-navy-900">Floor area</span>
            <span className="rounded-full bg-navy-50 px-3 py-0.5 font-semibold text-navy-900">{area} m²</span>
          </div>
          <input
            type="range"
            min={50}
            max={600}
            step={10}
            value={area}
            onChange={(e) => {
              setArea(Number(e.target.value));
              setPreset(-1);
            }}
            className="mt-3 w-full accent-leaf-500"
            aria-label="Floor area in square metres"
          />
          <div className="mt-3 inline-flex rounded-full border border-slate-200 p-1 text-sm">
            {(["bungalow", "duplex"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setPreset(-1);
                }}
                className={`rounded-full px-4 py-1.5 font-medium capitalize transition ${type === t ? "bg-navy-900 text-white" : "text-slate-600 hover:text-navy-900"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-between rounded-2xl bg-navy-900 p-6 text-white">
        <div>
          <p className="text-sm text-navy-100">Rough cost to build in {city}</p>
          {hasPrices ? (
            <p key={`${low}-${high}`} className="anim-up mt-2 text-3xl font-bold">
              {formatNaira(low)} <span className="text-lg font-medium text-navy-200">to</span> {formatNaira(high)}
            </p>
          ) : (
            <p className="mt-2 text-lg">Prices for {city} are being collected.</p>
          )}
          <p className="mt-3 text-xs leading-relaxed text-navy-200">
            Materials at this week&apos;s prices, plus labour and a buffer for surprises. A planning guide only:
            ask a quantity surveyor to confirm against your drawings.
          </p>
        </div>
        <Link href={`/estimator?type=${type}&area=${area}`} className="btn-primary mt-6 self-start">
          See the full breakdown →
        </Link>
      </div>
    </div>
  );
}
