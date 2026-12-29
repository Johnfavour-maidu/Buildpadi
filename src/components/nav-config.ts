/** The five main sections of the site. Each groups related pages under one menu. */
export type NavGroup = {
  label: string;
  href: string;
  /** Paths that belong to this section, used to underline it when you're on one of them. */
  matches: string[];
  links: { href: string; label: string; desc: string }[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Materials",
    href: "/marketplace",
    matches: ["/marketplace", "/smart", "/group-buys", "/leftovers", "/prices", "/orders"],
    links: [
      { href: "/marketplace", label: "Materials store", desc: "Cement, rods, blocks, tiles and more" },
      { href: "/smart", label: "Smart materials", desc: "Solar, insulation and modern options" },
      { href: "/group-buys", label: "Group deals", desc: "Buy together for bulk prices" },
      { href: "/leftovers", label: "Leftover materials", desc: "Buy or sell what's left after a build" },
      { href: "/prices", label: "Price tracker", desc: "This week's prices by city" },
    ],
  },
  {
    label: "Equipment",
    href: "/equipment",
    matches: ["/equipment", "/rentals"],
    links: [
      { href: "/equipment", label: "Rent equipment", desc: "Mixers, generators, excavators and more" },
      { href: "/rentals", label: "My rentals", desc: "Bookings, handover and return" },
      { href: "/dashboard/equipment", label: "List your equipment", desc: "Earn when your machines are idle" },
    ],
  },
  {
    label: "Professionals",
    href: "/pros",
    matches: ["/pros", "/jobs", "/training"],
    links: [
      { href: "/pros", label: "Find professionals", desc: "Verified builders, engineers and artisans" },
      { href: "/jobs", label: "Post a job for bids", desc: "Compare offers side by side" },
      { href: "/training", label: "Training & badges", desc: "Learn a skill and prove it" },
    ],
  },
  {
    label: "Plans & projects",
    href: "/plans",
    matches: ["/plans", "/projects", "/estimator", "/financing"],
    links: [
      { href: "/plans", label: "House plans", desc: "Ready-made designs with a cost to build" },
      { href: "/estimator", label: "Cost estimator", desc: "A rough budget in a minute" },
      { href: "/projects", label: "Project manager", desc: "Stages, photos, tasks and spending" },
      { href: "/financing", label: "Pay later & financing", desc: "Spread the cost through partner lenders" },
    ],
  },
  {
    label: "Services",
    href: "/services",
    matches: ["/services", "/requests", "/abroad", "/how-escrow-works"],
    links: [
      { href: "/services", label: "All services", desc: "Land checks, testing, trucks, cleanup" },
      { href: "/abroad", label: "Build from abroad", desc: "Inspections and updates in your currency" },
      { href: "/how-escrow-works", label: "How safe payments work", desc: "Your money is held until the job is done" },
      { href: "/requests", label: "My service requests", desc: "Quotes, bookings and reports" },
    ],
  },
];

export function activeGroup(pathname: string) {
  return NAV_GROUPS.find((g) => g.matches.some((m) => pathname === m || pathname.startsWith(`${m}/`)));
}
