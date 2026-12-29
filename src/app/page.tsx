import Link from "next/link";
import { count, desc, eq, gte, and } from "drizzle-orm";
import { db, hasDatabase, schema } from "@/lib/db";
import { getPriceBoard, listPros, listProducts } from "@/lib/queries";
import { categoryName, materialInfo, tradeName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { Avatar, RatingLine, Stars, VerifiedBadges } from "@/components/ui";
import { HeroScene, RollingWords } from "@/components/hero-scene";
import { CityPicker } from "@/components/city-picker";
import { CountUp } from "@/components/home/count-up";
import { MiniEstimator } from "@/components/home/mini-estimator";
import { ProductImage } from "@/components/product-image";
import { SampleTag, savedCity } from "@/components/store";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    title: "Buy materials",
    body: "Cement, blocks, rods, tiles and more from suppliers we have checked. Compare prices and get delivery to site.",
    href: "/marketplace",
    cta: "Browse materials",
    tone: "border-leaf-500/60 hover:border-leaf-500",
    dot: "bg-leaf-50 text-leaf-600 group-hover:bg-leaf-500",
  },
  {
    title: "Find pros you can trust",
    body: "Architects, engineers, builders and artisans with real portfolios, verified credentials and honest reviews.",
    href: "/pros",
    cta: "Find a professional",
    tone: "border-navy-300 hover:border-navy-600",
    dot: "bg-navy-50 text-navy-700 group-hover:bg-navy-700",
  },
  {
    title: "Pay safely",
    body: "Your money is held safely and released only when the materials arrive or the work is done.",
    href: "/how-escrow-works",
    cta: "How safe payments work",
    tone: "border-amber-300 hover:border-amber-500",
    dot: "bg-amber-50 text-amber-600 group-hover:bg-amber-500",
  },
  {
    title: "Track your build",
    body: "Stage-by-stage progress with dated, location-stamped site photos, so you always know what's happening.",
    href: "/projects",
    cta: "Start tracking",
    tone: "border-sky-300 hover:border-sky-500",
    dot: "bg-sky-50 text-sky-600 group-hover:bg-sky-500",
  },
];

const STAGES = [
  {
    stage: "Before you build",
    note: "Plan, check and budget",
    tone: "border-sky-300 hover:border-sky-500",
    head: "bg-sky-500",
    items: [
      ["/plans", "House plans", "Ready-made designs with a cost to build"],
      ["/estimator", "Cost estimator", "A rough budget at this week's prices"],
      ["/services/land-check", "Land checks", "Confirm the land and papers are genuine"],
      ["/financing", "Pay later", "Spread the cost through partner lenders"],
      ["/abroad", "Build from abroad", "Inspections, verified photos, your currency"],
    ],
  },
  {
    stage: "While you build",
    note: "Buy, hire and keep an eye on it",
    tone: "border-leaf-500/60 hover:border-leaf-500",
    head: "bg-leaf-500",
    items: [
      ["/jobs/new", "Contractor bids", "Post once, compare offers side by side"],
      ["/equipment", "Rent equipment", "Mixers, scaffolding, generators and more"],
      ["/group-buys", "Group deals", "Buy together for bulk prices"],
      ["/smart", "Smart materials", "Solar, insulation and more, explained simply"],
      ["/services/quality-testing", "Material testing", "Lab tests for blocks, rods and concrete"],
      ["/services/trucks", "Delivery trucks", "Tippers and trucks, booked in the app"],
      ["/projects", "Project manager", "Schedule, tasks, deliveries and expenses"],
    ],
  },
  {
    stage: "After you build",
    note: "Finish, clean up and look after it",
    tone: "border-amber-300 hover:border-amber-500",
    head: "bg-amber-500",
    items: [
      ["/services/cleanup", "Cleanup", "Post-construction cleaning and waste removal"],
      ["/leftovers", "Leftover materials", "Sell what's left, or buy someone else's"],
      ["/projects", "Handover & upkeep", "Records, warranties and maintenance reminders"],
      ["/training", "Training & badges", "For artisans: learn a skill and prove it"],
    ],
  },
];

const FAQ = [
  [
    "Where does my money go when I pay?",
    "Into a safe holding account, not to the seller or builder. They can see that the money is there, so they can start with confidence, but they can't touch it yet.",
  ],
  [
    "When is the money released?",
    "Only when you confirm. For materials, that's when the delivery arrives and you've checked it. For building work, it's stage by stage: you approve a stage (with photos as proof) and only that stage's money is released.",
  ],
  [
    "What if something goes wrong?",
    "Press “Report a problem” before you confirm. The money stays on hold while the Buildpadi team looks at the photos and messages from both sides, then decides whether to release it, refund you or split it.",
  ],
  [
    "Is there a fee?",
    "Buyers pay the listed price. Sellers and professionals pay a small service fee on completed orders, which is shown to them before they accept a job.",
  ],
  [
    "Can I use it if I live abroad?",
    "Yes. You can see amounts in pounds, dollars, euros or Canadian dollars, book independent site inspections, and approve each stage from wherever you are.",
  ],
];

async function loadHomeData(city: string, chosen: boolean) {
  const empty = { prices: [], pros: [], products: [], counts: null, testimonials: [] };
  if (!hasDatabase()) return empty;
  try {
    const { users, products, equipment, reviews, proProfiles, verifications } = schema;
    const [prices, pros, items, counts, testimonials] = await Promise.all([
      getPriceBoard(city),
      listPros({ city: chosen ? city : undefined, verifiedOnly: true }),
      listProducts({ city: chosen ? city : undefined }),
      Promise.all([
        db().select({ n: count() }).from(users).where(eq(users.role, "supplier")),
        db().select({ n: count() }).from(proProfiles),
        db().select({ n: count() }).from(products).where(eq(products.active, true)),
        db().select({ n: count() }).from(equipment).where(eq(equipment.active, true)),
        db().select({ n: count() }).from(verifications).where(eq(verifications.status, "verified")),
      ]).then(([a, b, c, d, e]) => ({ suppliers: a[0].n, pros: b[0].n, products: c[0].n, machines: d[0].n, checks: e[0].n })),
      db()
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          reviewer: users.name,
          isSample: users.isSample,
          subjectId: reviews.subjectId,
          trade: proProfiles.trade,
          city: proProfiles.city,
        })
        .from(reviews)
        .innerJoin(users, eq(users.id, reviews.reviewerId))
        .innerJoin(proProfiles, eq(proProfiles.userId, reviews.subjectId))
        .where(and(gte(reviews.rating, 5)))
        .orderBy(desc(reviews.createdAt))
        .limit(40),
    ]);
    // One featured product per category, so the row shows a bit of everything.
    // Headline products first: lab-tested, then the best-stocked items.
    const ranked = [...items].sort((a, b) => Number(b.tested) - Number(a.tested) || b.stock - a.stock);
    const seen = new Set<string>();
    const featured = ranked.filter((p) => p.imageUrl && !seen.has(p.category) && seen.add(p.category)).slice(0, 8);
    pros.sort((a, b) => b.rating.average * Math.log2(2 + b.rating.count) - a.rating.average * Math.log2(2 + a.rating.count));
    const pickedTestimonials: typeof testimonials = [];
    const trades = new Set<string>();
    const people = new Set<string>();
    for (const t of testimonials) {
      if (t.comment && !trades.has(t.trade) && !people.has(t.reviewer)) {
        trades.add(t.trade);
        people.add(t.reviewer);
        pickedTestimonials.push(t);
      }
      if (pickedTestimonials.length === 3) break;
    }
    return { prices: prices.slice(0, 8), pros: pros.slice(0, 3), products: featured, counts, testimonials: pickedTestimonials };
  } catch {
    return empty;
  }
}

export default async function Home() {
  const savedCityValue = await savedCity();
  const city = savedCityValue ?? "Lagos";
  const { prices, pros, products, counts, testimonials } = await loadHomeData(city, Boolean(savedCityValue));
  const estimatorPrices = Object.fromEntries(prices.map((p) => [p.material, p.latest]));
  const sample = prices.some((p) => p.demo);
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
            <div className="anim-up delay-4 mt-6">
              <CityPicker current={savedCityValue} />
            </div>
            <div className="anim-up delay-4 mt-6 flex flex-wrap gap-3">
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
                Today in {city}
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

      {/* How it works */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-bp py-14">
          <div className="text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-1 text-2xl font-bold text-navy-900 md:text-3xl">Three simple steps</h2>
          </div>
          <ol className="relative mt-10 grid gap-6 md:grid-cols-3">
            <div aria-hidden className="absolute top-7 right-[16%] left-[16%] hidden h-0.5 bg-gradient-to-r from-leaf-500 via-amber-400 to-sky-500 md:block" />
            {[
              ["🔍", "Find", "Search materials, machines and verified pros near you. Compare prices, photos and reviews.", "border-leaf-500", "/marketplace"],
              ["🔒", "Pay safely", "Your money is held, not handed over. It's released only when delivery arrives or the stage is done.", "border-amber-400", "/how-escrow-works"],
              ["📸", "Track", "Watch your build stage by stage with dated, location-stamped photos, from anywhere.", "border-sky-500", "/projects"],
            ].map(([icon, title, body, border, href], i) => (
              <li key={title} data-reveal className="relative text-center" style={{ transitionDelay: `${i * 120}ms` }}>
                <Link href={href} className="group block">
                  <span className={`relative mx-auto flex h-14 w-14 items-center justify-center rounded-full border-4 bg-white text-2xl shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:scale-110 ${border}`}>
                    {icon}
                  </span>
                  <p className="mt-4 text-xs font-bold tracking-widest text-slate-400 uppercase">Step {i + 1}</p>
                  <h3 className="mt-1 text-lg font-bold text-navy-900">{title}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-slate-600">{body}</p>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section className="border-b border-slate-200 bg-navy-50">
        <div className="container-bp py-16">
          <p className="eyebrow">Everything in one place</p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900 md:text-3xl">From the first block to the final handover</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Link
                key={f.title}
                href={f.href}
                className={`group flex flex-col rounded-2xl border-2 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${f.tone}`}
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold transition duration-300 group-hover:text-white ${f.dot}`}>
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-navy-900">{f.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{f.body}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-leaf-600">
                  {f.cta}
                  <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured materials */}
      {products.length > 0 && (
        <section className="border-b border-slate-200 bg-white">
          <div className="container-bp py-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Popular materials{savedCityValue ? ` in ${city}` : ""}</p>
                <h2 className="mt-1 text-2xl font-bold text-navy-900">Shop what every build needs</h2>
              </div>
              <Link href="/marketplace" className="btn-outline">
                Visit the store →
              </Link>
            </div>
            <div className="mt-8 flex snap-x gap-4 overflow-x-auto pb-3 lg:grid lg:grid-cols-4 lg:overflow-visible">
              {products.map((p) => (
                <Link key={p.id} href={`/marketplace/${p.id}`} className="card group flex w-60 shrink-0 snap-start flex-col overflow-hidden lg:w-auto">
                  <ProductImage src={p.imageUrl} category={p.category} alt={p.name} width={480} />
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">{categoryName(p.category)}</p>
                    <p className="mt-1 line-clamp-2 text-sm font-semibold text-navy-900">{p.name}</p>
                    <p className="mt-auto pt-3 font-bold text-navy-900">
                      {formatNaira(p.priceNaira)} <span className="text-xs font-normal text-slate-500">/ {p.unit}</span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mini estimator */}
      <section className="border-b border-slate-200 bg-leaf-50/70">
        <div className="container-bp py-16">
          <p className="eyebrow">Free cost estimator</p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900">How much will your house cost?</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Pick a house type and size for a rough budget in seconds.
            {sample && " (Uses sample prices while the price tracker is in preview.)"}
          </p>
          <div className="mt-8">
            <MiniEstimator prices={estimatorPrices} city={city} />
          </div>
        </div>
      </section>

      {/* More ways, grouped by stage */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-bp py-16">
          <p className="eyebrow">One app, the whole build</p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900">More ways Buildpadi helps, at every stage</h2>
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {STAGES.map((st) => (
              <div key={st.stage} data-reveal className="flex flex-col">
                <div className="flex items-center gap-3">
                  <span className={`h-8 w-1.5 rounded-full ${st.head}`} />
                  <div>
                    <h3 className="font-bold text-navy-900">{st.stage}</h3>
                    <p className="text-xs text-slate-500">{st.note}</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3">
                  {st.items.map(([href, title, body]) => (
                    <Link
                      key={title}
                      href={href}
                      className={`group flex items-center justify-between gap-3 rounded-xl border-2 bg-white px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${st.tone}`}
                    >
                      <span>
                        <span className="block text-sm font-semibold text-navy-900">{title}</span>
                        <span className="block text-xs leading-relaxed text-slate-500">{body}</span>
                      </span>
                      <span className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-leaf-500">→</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Numbers */}
      {counts && (
        <section className="relative overflow-hidden bg-navy-900 text-white">
          <div
            aria-hidden
            className="anim-drift pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 2px, transparent 2px 28px)" }}
          />
          <div className="container-bp relative py-14">
            <div className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-5">
              {[
                [counts.suppliers, "Suppliers & hire firms"],
                [counts.pros, "Professionals"],
                [counts.products, "Materials listed"],
                [counts.machines, "Machines for hire"],
                [counts.checks, "Checks completed"],
              ].map(([n, label]) => (
                <div key={label as string}>
                  <p className="text-4xl font-bold text-leaf-500">
                    <CountUp to={n as number} />
                  </p>
                  <p className="mt-1 text-sm text-navy-100">{label}</p>
                </div>
              ))}
            </div>
            {sample && <p className="mt-8 text-center text-xs text-navy-200">Counts include sample listings while Buildpadi is in preview.</p>}
          </div>
        </section>
      )}

      {/* Trust strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-bp py-16">
          <p className="eyebrow">Why people trust us</p>
          <h2 className="mt-1 text-2xl font-bold text-navy-900">Built on trust, not promises</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              ["Verified, not just listed", "We check IDs, business registration and professional bodies like COREN and ARCON, and show you exactly what was checked."],
              ["Reviews you can believe", "Only people who actually did business through Buildpadi can leave a review."],
              ["Your money, protected", "Payments sit safely with us until you confirm delivery or approve the work."],
            ].map(([t, b]) => (
              <div key={t} className="card border-t-4 border-t-leaf-500 p-6">
                <h3 className="font-semibold text-navy-900">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured pros + testimonials */}
      {pros.length > 0 && (
        <section className="border-b border-slate-200 bg-leaf-50/60">
          <div className="container-bp py-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Verified professionals{savedCityValue ? ` in ${city}` : ""}</p>
                <h2 className="mt-1 text-2xl font-bold text-navy-900">Skilled hands, ready to work</h2>
              </div>
              <Link href="/pros" className="btn-outline">
                See all →
              </Link>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {pros.map((p) => (
                <Link key={p.id} href={`/pros/${p.id}`} className="card p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} url={p.avatarUrl} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-semibold text-navy-900">
                        <span className="truncate">{p.name}</span>
                        {p.isSample && <SampleTag />}
                      </p>
                      <p className="text-sm text-slate-500">
                        {tradeName(p.trade)} · {p.city}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">{p.headline}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <RatingLine rating={p.rating} />
                    <VerifiedBadges badges={p.badges} compact />
                  </div>
                </Link>
              ))}
            </div>

            {testimonials.length > 0 && (
              <div className="mt-12">
                <h3 className="text-lg font-bold text-navy-900">What clients say</h3>
                <div className="mt-4 grid gap-5 md:grid-cols-3">
                  {testimonials.map((t) => (
                    <figure key={t.id} data-reveal className="relative rounded-2xl border-2 border-leaf-500/30 bg-white p-6 shadow-sm">
                      <span aria-hidden className="absolute -top-4 left-5 text-5xl leading-none text-leaf-500">“</span>
                      <Stars rating={t.rating} />
                      <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">{t.comment}</blockquote>
                      <figcaption className="mt-4 flex items-center gap-2 text-sm">
                        <Avatar name={t.reviewer} size={32} />
                        <span>
                          <span className="block font-semibold text-navy-900">{t.reviewer}</span>
                          <span className="block text-xs text-slate-500">
                            Hired {/^[aeiou]/i.test(tradeName(t.trade)) ? "an" : "a"} {tradeName(t.trade).toLowerCase()} in {t.city}
                          </span>
                        </span>
                        {t.isSample && <SampleTag className="ml-auto" />}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-bp grid gap-10 py-16 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 className="mt-1 text-2xl font-bold text-navy-900">How safe payments work</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              The short version: you pay Buildpadi, we hold it, and the money only moves when you say the job is done.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/how-escrow-works" className="btn-navy">
                Read the full guide
              </Link>
              {process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP && (
                <a
                  href={`https://wa.me/${process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP.replace(/\D/g, "")}?text=${encodeURIComponent("Hello Buildpadi, I have a question about safe payments.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn border-2 border-[#25D366] text-[#128C7E] hover:bg-[#25D366] hover:text-white"
                >
                  Ask us on WhatsApp
                </a>
              )}
            </div>
          </div>
          <div className="space-y-3">
            {FAQ.map(([q, a], i) => (
              <details key={q} className="group rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 transition open:border-leaf-500 hover:border-leaf-500/60" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-navy-900">
                  {q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-leaf-50 text-leaf-700 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Get the app */}
      <section className="border-b border-slate-200 bg-navy-50">
        <div className="container-bp flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
          <div className="flex items-center gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" className="anim-float h-16 w-16 rounded-2xl border border-slate-200 shadow-md" />
            <div>
              <h2 className="text-xl font-bold text-navy-900">Take Buildpadi with you</h2>
              <p className="mt-1 max-w-xl text-sm text-slate-600">
                Install the app on your phone to order materials, approve stages and see new site photos the moment
                they&apos;re posted. It takes a few seconds and uses very little storage.
              </p>
            </div>
          </div>
          <Link href="/app" className="btn-navy shrink-0 px-6 py-3">
            Get the app →
          </Link>
        </div>
      </section>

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
