import Link from "next/link";
import type { Badge, Rating } from "@/lib/queries";
import { initials } from "@/lib/format";

const BADGE_ICON: Record<string, string> = {
  id: "ID",
  business: "CAC",
  professional_body: "PRO",
  site_visit: "VISIT",
  skills_test: "SKILL",
};

export function VerifiedBadges({ badges, compact }: { badges: Badge[]; compact?: boolean }) {
  if (badges.length === 0) {
    return compact ? null : (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">
        Not yet verified
      </span>
    );
  }
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-leaf-50 px-2 py-0.5 text-xs font-medium text-leaf-700">
        <CheckIcon /> Verified
      </span>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {badges.map((b) => (
        <span
          key={b.label}
          title={b.label}
          className="inline-flex items-center gap-1.5 rounded-full border border-leaf-100 bg-leaf-50 px-2.5 py-1 text-xs font-medium text-leaf-700"
        >
          <CheckIcon />
          {b.label}
          <span className="sr-only">({BADGE_ICON[b.type]})</span>
        </span>
      ))}
    </div>
  );
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
          <path
            d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z"
            fill={i <= Math.round(rating) ? "#f5a524" : "#e2e8f0"}
          />
        </svg>
      ))}
    </span>
  );
}

export function RatingLine({ rating }: { rating: Rating }) {
  if (rating.count === 0) return <span className="text-xs text-slate-400">No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
      <Stars rating={rating.average} />
      <span className="font-semibold text-slate-800">{rating.average.toFixed(1)}</span>
      <span>({rating.count})</span>
    </span>
  );
}

export function Avatar({ name, url, size = 48 }: { name: string; url?: string | null; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-navy-900 font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-200 bg-navy-50/60">
      <div className="container-bp py-10">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl font-bold text-navy-900">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-slate-600">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <p className="text-lg font-semibold text-navy-900">{title}</p>
      {body && <p className="mt-1 max-w-md text-sm text-slate-500">{body}</p>}
      {action && (
        <Link href={action.href} className="btn-primary mt-5">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function SetupNotice() {
  return (
    <div className="container-bp py-16">
      <div className="card mx-auto max-w-xl p-8 text-center">
        <p className="text-lg font-semibold text-navy-900">Database not connected yet</p>
        <p className="mt-2 text-sm text-slate-600">
          Connect a Neon database to this Vercel project (Storage → Neon) so this page can load
          live data.
        </p>
      </div>
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  awaiting_payment: "bg-amber-50 text-amber-700",
  in_escrow: "bg-navy-50 text-navy-700",
  delivered: "bg-sky-50 text-sky-700",
  released: "bg-leaf-50 text-leaf-700",
  disputed: "bg-red-50 text-red-700",
  cancelled: "bg-slate-100 text-slate-500",
  not_started: "bg-slate-100 text-slate-600",
  funded: "bg-navy-50 text-navy-700",
  in_progress: "bg-amber-50 text-amber-700",
  submitted: "bg-sky-50 text-sky-700",
  approved: "bg-leaf-50 text-leaf-700",
  planning: "bg-slate-100 text-slate-600",
  active: "bg-amber-50 text-amber-700",
  completed: "bg-leaf-50 text-leaf-700",
  paused: "bg-slate-100 text-slate-500",
  open: "bg-leaf-50 text-leaf-700",
  awarded: "bg-navy-50 text-navy-700",
  closed: "bg-slate-100 text-slate-500",
  accepted: "bg-leaf-50 text-leaf-700",
  declined: "bg-slate-100 text-slate-500",
  withdrawn: "bg-slate-100 text-slate-500",
  requested: "bg-amber-50 text-amber-700",
  confirmed: "bg-sky-50 text-sky-700",
  paid: "bg-navy-50 text-navy-700",
  on_hire: "bg-amber-50 text-amber-700",
  returned: "bg-sky-50 text-sky-700",
  quoted: "bg-sky-50 text-sky-700",
  scheduled: "bg-amber-50 text-amber-700",
  available: "bg-leaf-50 text-leaf-700",
  reserved: "bg-amber-50 text-amber-700",
  sold: "bg-slate-100 text-slate-500",
  succeeded: "bg-leaf-50 text-leaf-700",
  failed: "bg-slate-100 text-slate-500",
};

const STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  in_escrow: "Paid · held safely",
  delivered: "Delivered",
  released: "Completed · paid out",
  disputed: "In dispute",
  cancelled: "Cancelled",
  not_started: "Not started",
  funded: "Funded · held safely",
  in_progress: "In progress",
  submitted: "Done · awaiting your approval",
  approved: "Approved · paid out",
  planning: "Planning",
  active: "Active",
  completed: "Completed",
  paused: "Paused",
  open: "Open for bids",
  awarded: "Awarded",
  closed: "Closed",
  accepted: "Accepted",
  declined: "Declined",
  withdrawn: "Withdrawn",
  requested: "Requested",
  confirmed: "Confirmed · awaiting payment",
  paid: "Paid · held safely",
  on_hire: "On hire",
  returned: "Returned · awaiting check",
  quoted: "Quote ready",
  scheduled: "Scheduled",
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  succeeded: "Target reached",
  failed: "Target not reached",
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${STATUS_STYLES[status] ?? "bg-slate-100"}`}>
      {label ?? STATUS_LABELS[status] ?? status}
    </span>
  );
}
