import Link from "next/link";
import Image from "next/image";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: "Buy & rent",
    links: [
      ["/marketplace", "Buy materials"],
      ["/group-buys", "Group deals"],
      ["/leftovers", "Leftover materials"],
      ["/smart", "Smart materials"],
      ["/equipment", "Rent equipment"],
      ["/prices", "Price tracker"],
      ["/estimator", "Cost estimator"],
    ],
  },
  {
    title: "Hire & build",
    links: [
      ["/pros", "Find professionals"],
      ["/jobs/new", "Post a job for bids"],
      ["/jobs", "Jobs open for bids"],
      ["/projects", "Track a project"],
      ["/plans", "House plans"],
      ["/abroad", "Build from abroad"],
      ["/financing", "Pay later & financing"],
    ],
  },
  {
    title: "Services",
    links: [
      ["/services/land-check", "Land & document checks"],
      ["/services/quality-testing", "Material testing"],
      ["/services/site-inspection", "Site inspection"],
      ["/services/trucks", "Delivery trucks"],
      ["/services/cleanup", "Cleanup & disposal"],
      ["/how-escrow-works", "How safe payments work"],
    ],
  },
  {
    title: "Grow with us",
    links: [
      ["/signup?role=supplier", "Sell materials"],
      ["/signup?role=pro", "List your skills"],
      ["/dashboard/equipment", "List your equipment"],
      ["/dashboard/plans", "Sell house plans"],
      ["/training", "Training & badges"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-20 bg-navy-950 text-navy-100">
      <div className="container-bp grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <Image src="/brand/logo-light.png" alt="Buildpadi" width={150} height={35} />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-navy-200">
            Nigeria&apos;s construction community. Buy materials, hire verified professionals, pay safely and
            watch your building go up.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="mb-3 text-sm font-semibold text-white">{col.title}</p>
            <ul className="space-y-2 text-sm">
              {col.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-navy-800">
        <div className="container-bp flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-navy-200">
          <p>© {new Date().getFullYear()} Buildpadi. Built in Nigeria.</p>
          <div className="flex gap-4">
            <Link href="/app" className="hover:text-white">Get the app</Link>
            <Link href="/photo-credits" className="hover:text-white">Photo credits</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
