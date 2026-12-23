import type { Metadata } from "next";
import Link from "next/link";
import { hasDatabase } from "@/lib/db";
import { getPriceBoard } from "@/lib/queries";
import { CITIES, materialInfo } from "@/lib/constants";
import { formatDate, formatNaira } from "@/lib/format";
import { EmptyState, PageHeader, SetupNotice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Building material prices" };

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 96,
    h = 28;
  const min = Math.min(...values),
    max = Math.max(...values);
  const span = max - min || 1;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - ((v - min) / span) * (h - 4)}`)
    .join(" ");
  const up = values[values.length - 1] >= values[0];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <polyline points={pts} fill="none" stroke={up ? "#0b2150" : "#04a57a"} strokeWidth="1.75" />
    </svg>
  );
}

export default async function PricesPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  const { city: cityParam } = await searchParams;
  const city = CITIES.includes(cityParam as (typeof CITIES)[number]) ? cityParam! : "Lagos";
  if (!hasDatabase()) return <SetupNotice />;
  const board = await getPriceBoard(city);
  const updated = board.reduce((d, r) => (r.recordedOn > d ? r.recordedOn : d), "");

  return (
    <>
      <PageHeader eyebrow="Free · updated weekly" title="Price tracker">
        Today&apos;s prices for common building materials, so you know when a quote is fair.
      </PageHeader>
      <div className="container-bp py-8">
        <div className="flex flex-wrap gap-2">
          {CITIES.map((c) => (
            <Link
              key={c}
              href={`/prices?city=${encodeURIComponent(c)}`}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                c === city ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {c}
            </Link>
          ))}
        </div>

        {board.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={`No prices recorded for ${city} yet`} body="Check back soon, or choose another city." />
          </div>
        ) : (
          <>
            {board.some((r) => r.demo) && (
              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <strong>Sample prices:</strong> these figures are demo data for testing the app, not
                real market prices.
              </div>
            )}
            <div className="card mt-6 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Material</th>
                    <th className="px-4 py-3 text-right font-semibold">Price</th>
                    <th className="px-4 py-3 text-right font-semibold">Vs last week</th>
                    <th className="px-4 py-3 font-semibold">Last 12 weeks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {board.map((r) => {
                    const info = materialInfo(r.material);
                    const change = r.previous ? ((r.latest - r.previous) / r.previous) * 100 : null;
                    return (
                      <tr key={r.material}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-navy-900">{info?.name ?? r.material}</p>
                          <p className="text-xs text-slate-500">per {info?.unit}</p>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-navy-900">
                          {formatNaira(r.latest)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {change === null ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                            <span
                              className={
                                change > 0 ? "text-red-600" : change < 0 ? "text-leaf-600" : "text-slate-500"
                              }
                            >
                              {change > 0 ? "▲" : change < 0 ? "▼" : ""} {Math.abs(change).toFixed(1)}%
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Sparkline values={r.history.map((h) => h.priceNaira)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Last updated {formatDate(updated)}. Prices are averages from supplier listings and
              market checks. Your final price may vary by quantity and delivery distance.
            </p>
          </>
        )}
      </div>
    </>
  );
}
