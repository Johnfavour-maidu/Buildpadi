import Link from "next/link";
import { hasDatabase } from "@/lib/db";
import { getPriceBoard, listPros } from "@/lib/queries";
import { materialInfo, tradeName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { Avatar, RatingLine, VerifiedBadges } from "@/components/ui";
import { HeroScene, RollingWords } from "@/components/hero-scene";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    title: "Buy materials",
    body: "Cement, blocks, rods, tiles and more from suppliers we have checked. Compare prices and get delivery to site.",
    href: "/marketplace",
    cta: "Browse materials",
  },
  {
    title: "Find pros you can trust",
    body: "Architects, engineers, builders and artisans with real portfolios, verified credentials and honest reviews.",
    href: "/pros",
    cta: "Find a professional",
  },
  {
    title: "Pay safely",
    body: "Your money is held safely and released only when the materials arrive or the work is done.",
    href: "/how-escrow-works",
    cta: "How safe payments work",
  },
  {
    title: "Track your build",
    body: "Stage-by-stage progress with dated, location-stamped site photos, so you always know what's happening.",
    href: "/projects",
    cta: "Start tracking",
  },
];

async function loadHomeData() {
  if (!hasDatabase()) return { prices: [], pros: [] };
  try {
    const [prices, pros] = await Promise.all([
      getPriceBoard("Lagos"),
      listPros({ verifiedOnly: true }),
    ]);
    return { prices: prices.slice(0, 8), pros: pros.slice(0, 3) };
  } catch {
    return { prices: [], pros: [] };
  }
}

export default async function Home() {
  const { prices, pros } = await loadHomeData();
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="container-bp relative grid items-center gap-8 pt-14 pb-10 md:grid-cols-2 md:pt-20 md:pb-14">
          <div>
            <p className="anim-up inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wider text-leaf-500 uppercase">
              <span className="anim-pulse-dot h-2 w-2 rounded-full bg-leaf-500" />
              Nigeria&apos;s construction community
            </p>
            <h1 className="anim-up delay-1 mt-4 text-4xl leading-tight font-bold md:text-5xl">
              Build with people{" "}
              <span className="text-leaf-500">you can trust.</span>
            </h1>
            <p className="anim-up delay-2 mt-4 text-xl font-semibold text-white md:text-2xl">
              One app for{" "}
              <RollingWords
                words={[
                  "building materials",
                  "verified professionals",
                  "equipment rental",
                  "safe payments",
                  "site tracking",
                ]}
              />
            </p>
            <p className="anim-up delay-3 mt-4 max-w-lg text-base text-navy-100 md:text-lg">
              Buy from verified suppliers, hire checked professionals, pay
              safely and watch your building go up, from anywhere in the world.
            </p>
            <div className="anim-up delay-4 mt-8 flex flex-wrap gap-3">
              <Link
                href="/marketplace"
                className="btn-primary px-6 py-3 text-base"
              >
                Buy materials
              </Link>
              <Link
                href="/pros"
                className="btn border-2 border-white/30 px-6 py-3 text-base text-white hover:border-white hover:bg-white/10"
              >
                Find a professional
              </Link>
            </div>
          </div>
          <div className="anim-in delay-2">
            <HeroScene />
          </div>
        </div>

        {/* Live prices ticker */}
        {prices.length > 0 && (
          <div className="relative border-t border-white/10 bg-navy-950/60">
            <div className="container-bp flex items-center gap-4 py-3 text-sm">
              <Link
                href="/prices"
                className="shrink-0 rounded-full bg-leaf-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-leaf-600"
              >
                Today in Lagos
                {prices.some((p) => p.demo) && " · sample"}
              </Link>
              <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
                <div className="marquee flex w-max gap-10">
                  {[...prices, ...prices].map((p, i) => {
                    const change = p.previous
                      ? ((p.latest - p.previous) / p.previous) * 100
                      : 0;
                    return (
                      <span
                        key={i}
                        className="flex items-center gap-2 whitespace-nowrap"
                      >
                        <span className="text-navy-100">
                          {materialInfo(p.material)?.name}
                        </span>
                        <span className="font-semibold">
                          {formatNaira(p.latest)}
                        </span>
                        <span
                          className={`text-xs ${
                            change > 0
                              ? "text-amber-300"
                              : change < 0
                                ? "text-leaf-500"
                                : "text-navy-200"
                          }`}
                        >
                          {change > 0 ? "▲" : change < 0 ? "▼" : "•"}{" "}
                          {Math.abs(change).toFixed(1)}%
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Features */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-bp py-16">
          <p className="eyebrow">Everything in one place</p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900 md:text-3xl">
            From the first block to the final handover
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Link
                key={f.title}
                href={f.href}
                className="card group flex flex-col p-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf-50 text-sm font-bold text-leaf-600 transition duration-300 group-hover:bg-leaf-500 group-hover:text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-navy-900">{f.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                  {f.body}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-leaf-600">
                  {f.cta}
                  <span className="transition-transform duration-200 group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* More ways */}
      <section className="border-b border-slate-200 bg-navy-50">
        <div className="container-bp py-16">
          <p className="eyebrow">One app, the whole build</p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900">
            More ways Buildpadi helps
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              [
                "/estimator",
                "Cost estimator",
                "A rough cost for your building at this week's prices",
              ],
              [
                "/jobs/new",
                "Contractor bids",
                "Post once, compare offers side by side",
              ],
              [
                "/equipment",
                "Rent equipment",
                "Mixers, scaffolding, generators and more",
              ],
              ["/group-buys", "Group deals", "Buy together for bulk prices"],
              [
                "/leftovers",
                "Leftover materials",
                "Buy or sell what's left after a build",
              ],
              [
                "/services/land-check",
                "Land checks",
                "Confirm the land and papers are genuine",
              ],
              [
                "/services/quality-testing",
                "Material testing",
                "Lab tests for blocks, rods and concrete",
              ],
              [
                "/services/trucks",
                "Delivery trucks",
                "Tippers and trucks, booked in the app",
              ],
              [
                "/services/cleanup",
                "Cleanup",
                "Post-construction cleaning and waste removal",
              ],
              [
                "/abroad",
                "Build from abroad",
                "Inspections, verified photos, your currency",
              ],
              [
                "/plans",
                "House plans",
                "Ready-made designs with a cost estimate",
              ],
              [
                "/smart",
                "Smart materials",
                "Solar, insulation and more, explained simply",
              ],
              [
                "/financing",
                "Pay later",
                "Spread the cost through partner lenders",
              ],
              [
                "/training",
                "Training & badges",
                "Learn a skill and prove it on your profile",
              ],
              [
                "/projects",
                "Project manager",
                "Schedule, tasks, deliveries and expenses",
              ],
            ].map(([href, title, body]) => (
              <Link key={href} href={href} className="card p-4">
                <p className="text-sm font-semibold text-navy-900">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {body}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-bp py-16">
          <p className="eyebrow">Why people trust us</p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900">
            Built on trust, not promises
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              [
                "Verified, not just listed",
                "We check IDs, business registration and professional bodies like COREN and ARCON, and show you exactly what was checked.",
              ],
              [
                "Reviews you can believe",
                "Only people who actually did business through Buildpadi can leave a review.",
              ],
              [
                "Your money, protected",
                "Payments sit safely with us until you confirm delivery or approve the work.",
              ],
            ].map(([t, b]) => (
              <div key={t} className="card border-t-4 border-t-leaf-500 p-6">
                <h3 className="font-semibold text-navy-900">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {b}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured pros */}
      {pros.length > 0 && (
        <section className="border-b border-slate-200 bg-leaf-50/60">
          <div className="container-bp py-16">
            <div className="flex items-end justify-between">
              <div>
                <p className="eyebrow">Verified professionals</p>
                <h2 className="mt-1 text-2xl font-bold text-navy-900">
                  Skilled hands, ready to work
                </h2>
              </div>
              <Link href="/pros" className="btn-outline hidden sm:inline-flex">
                See all
              </Link>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {pros.map((p) => (
                <Link key={p.id} href={`/pros/${p.id}`} className="card p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} url={p.avatarUrl} />
                    <div>
                      <p className="font-semibold text-navy-900">{p.name}</p>
                      <p className="text-sm text-slate-500">
                        {tradeName(p.trade)} · {p.city}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                    {p.headline}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <RatingLine rating={p.rating} />
                    <VerifiedBadges badges={p.badges} compact />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Join CTA */}
      <section className="bg-white py-16">
        <div className="container-bp">
          <div
            data-reveal
            className="relative grid gap-6 overflow-hidden rounded-3xl border border-leaf-600 bg-leaf-500 p-8 text-white shadow-xl shadow-leaf-500/20 md:grid-cols-2 md:p-12"
          >
            <div
              aria-hidden
              className="anim-drift pointer-events-none absolute inset-0 opacity-10"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(135deg, #fff 0 2px, transparent 2px 28px)",
              }}
            />
            <div className="relative">
              <h2 className="text-2xl font-bold">
                Sell materials or offer your skills?
              </h2>
              <p className="mt-2 text-leaf-50">
                Reach clients who are ready to build. Get verified and stand
                out.
              </p>
            </div>
            <div className="relative flex flex-wrap items-center gap-3 md:justify-end">
              <Link
                href="/signup?role=supplier"
                className="btn bg-white px-5 py-3 text-navy-900 hover:bg-leaf-50"
              >
                I sell materials
              </Link>
              <Link
                href="/signup?role=pro"
                className="btn bg-navy-900 px-5 py-3 text-white hover:bg-navy-800"
              >
                I&apos;m a professional
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
