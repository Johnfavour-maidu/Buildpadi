import { categoryName } from "@/lib/constants";
import { CATEGORY_PHOTOS } from "@/lib/product-photos";
import { resizePhoto } from "@/lib/photos";

/** Simple line icons for each material category (used when a listing has no photo). */
export function CategoryIcon({ slug, className = "h-10 w-10" }: { slug: string; className?: string }) {
  const common = {
    className,
    viewBox: "0 0 48 48",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (slug) {
    case "cement-concrete":
      return (
        <svg {...common}>
          <path d="M12 10h24l3 30H9z" />
          <path d="M12 10l3-4h18l3 4M16 22h16M16 28h10" />
        </svg>
      );
    case "blocks-bricks":
      return (
        <svg {...common}>
          <rect x="6" y="28" width="16" height="10" rx="1.5" />
          <rect x="26" y="28" width="16" height="10" rx="1.5" />
          <rect x="16" y="16" width="16" height="10" rx="1.5" />
          <path d="M11 33h6M31 33h6M21 21h6" />
        </svg>
      );
    case "steel":
      return (
        <svg {...common}>
          <path d="M6 34L34 6M12 40L40 12M18 44L44 18" />
          <path d="M10 30l2 2M16 24l2 2M22 18l2 2M28 12l2 2" />
        </svg>
      );
    case "sand-granite":
      return (
        <svg {...common}>
          <path d="M4 40c6-14 12-22 20-22s14 8 20 22z" />
          <circle cx="18" cy="32" r="1.2" />
          <circle cx="26" cy="28" r="1.2" />
          <circle cx="30" cy="35" r="1.2" />
        </svg>
      );
    case "roofing":
      return (
        <svg {...common}>
          <path d="M4 26L24 8l20 18" />
          <path d="M10 22v18h28V22M10 30h28M10 36h28" />
        </svg>
      );
    case "tiles-finishes":
      return (
        <svg {...common}>
          <rect x="6" y="6" width="16" height="16" rx="2" />
          <rect x="26" y="6" width="16" height="16" rx="2" />
          <rect x="6" y="26" width="16" height="16" rx="2" />
          <rect x="26" y="26" width="16" height="16" rx="2" />
        </svg>
      );
    case "plumbing":
      return (
        <svg {...common}>
          <path d="M6 16h20a8 8 0 018 8v18" />
          <path d="M6 26h18a2 2 0 012 2v14" />
          <path d="M28 42h14M6 12v18" />
        </svg>
      );
    case "electrical":
      return (
        <svg {...common}>
          <path d="M26 4L10 28h12l-2 16 18-26H26z" />
        </svg>
      );
    case "wood":
      return (
        <svg {...common}>
          <rect x="6" y="12" width="36" height="8" rx="1.5" />
          <rect x="6" y="22" width="36" height="8" rx="1.5" />
          <rect x="6" y="32" width="36" height="8" rx="1.5" />
          <path d="M14 16h8M26 26h10M12 36h6" />
        </svg>
      );
    case "paint":
      return (
        <svg {...common}>
          <path d="M10 16h28v22a4 4 0 01-4 4H14a4 4 0 01-4-4z" />
          <path d="M10 16c0-4 6-8 14-8s14 4 14 8" />
          <path d="M18 26h12" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="8" y="8" width="32" height="32" rx="4" />
        </svg>
      );
  }
}

const TINTS: Record<string, string> = {
  "cement-concrete": "from-slate-100 to-slate-200 text-slate-500",
  "blocks-bricks": "from-stone-100 to-stone-200 text-stone-500",
  steel: "from-zinc-100 to-zinc-200 text-zinc-500",
  "sand-granite": "from-amber-50 to-amber-100 text-amber-600",
  roofing: "from-sky-50 to-sky-100 text-sky-600",
  "tiles-finishes": "from-rose-50 to-rose-100 text-rose-500",
  plumbing: "from-cyan-50 to-cyan-100 text-cyan-600",
  electrical: "from-yellow-50 to-yellow-100 text-yellow-600",
  wood: "from-orange-50 to-orange-100 text-orange-600",
  paint: "from-violet-50 to-violet-100 text-violet-500",
};

/**
 * A product photo that zooms gently when its card is hovered.
 * Falls back to a stock photo for the category, then to a tinted icon tile.
 */
export function ProductImage({
  src,
  category,
  alt,
  className = "aspect-[4/3]",
  width = 640,
}: {
  src?: string | null;
  category: string;
  alt: string;
  className?: string;
  /** Pixel width to request from the photo service. */
  width?: number;
}) {
  const raw = src || CATEGORY_PHOTOS[category];
  const photo = raw ? resizePhoto(raw, width, Math.round((width * 3) / 4)) : null;
  return (
    <div className={`relative overflow-hidden bg-slate-50 ${className}`}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <div
          className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br ${TINTS[category] ?? "from-navy-50 to-navy-100 text-navy-600"}`}
        >
          <CategoryIcon slug={category} className="h-14 w-14 transition duration-500 group-hover:scale-110 group-hover:-rotate-3" />
          <span className="text-xs font-medium">{categoryName(category)}</span>
        </div>
      )}
    </div>
  );
}
