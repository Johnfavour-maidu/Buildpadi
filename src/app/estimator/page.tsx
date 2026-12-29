import type { Metadata } from "next";
import { hasDatabase } from "@/lib/db";
import { getPriceBoard } from "@/lib/queries";
import { CITIES } from "@/lib/constants";
import { PageHeader, SetupNotice } from "@/components/ui";
import { Estimator } from "./estimator";
import { savedCity } from "@/components/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Building cost estimator" };

export default async function EstimatorPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; area?: string }>;
}) {
  const sp = await searchParams;
  const city = await savedCity();
  const area = Number(sp.area);
  if (!hasDatabase()) return <SetupNotice />;
  const boards = await Promise.all(CITIES.map((c) => getPriceBoard(c)));
  const prices: Record<string, Record<string, number>> = {};
  let demo = false;
  CITIES.forEach((city, i) => {
    prices[city] = Object.fromEntries(boards[i].map((r) => [r.material, r.latest]));
    if (boards[i].some((r) => r.demo)) demo = true;
  });

  return (
    <>
      <PageHeader eyebrow="Free tool" title="How much will my building cost?">
        Tell us what you want to build and get a rough list of materials and cost at this week&apos;s prices.
      </PageHeader>
      <div className="container-bp py-8">
        {demo && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <strong>Sample prices:</strong> the price tracker currently holds demo data, so these estimates are for testing only.
          </div>
        )}
        <Estimator
          prices={prices}
          cities={[...CITIES]}
          initial={{
            city,
            type: sp.type === "duplex" ? "duplex" : sp.type === "bungalow" ? "bungalow" : undefined,
            area: area >= 20 && area <= 5000 ? area : undefined,
          }}
        />
      </div>
    </>
  );
}
