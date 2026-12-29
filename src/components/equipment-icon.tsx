/** Simple line icons for equipment categories. */
export function EquipmentIcon({ slug, className = "h-8 w-8" }: { slug: string; className?: string }) {
  const p = {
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
    case "concrete-mixer":
      return (
        <svg {...p}>
          <path d="M10 14l20-6 6 18-20 6z" />
          <path d="M16 32l-4 8M30 28l6 12M8 40h32" />
          <circle cx="24" cy="20" r="3" />
        </svg>
      );
    case "vibrator-compactor":
      return (
        <svg {...p}>
          <rect x="8" y="30" width="32" height="8" rx="2" />
          <path d="M18 30V18h12v12M24 18V8M18 8h12" />
        </svg>
      );
    case "scaffolding":
      return (
        <svg {...p}>
          <path d="M10 6v36M38 6v36M10 14h28M10 26h28M10 38h28M10 14l28 12M38 26L10 38" />
        </svg>
      );
    case "tile-tools":
      return (
        <svg {...p}>
          <rect x="6" y="22" width="18" height="18" rx="2" />
          <path d="M28 8l14 14-6 6-14-14zM22 30l6-6" />
        </svg>
      );
    case "generator":
      return (
        <svg {...p}>
          <rect x="6" y="14" width="36" height="22" rx="3" />
          <path d="M12 36v4M36 36v4M26 18l-6 8h6l-4 8" />
        </svg>
      );
    case "excavator":
      return (
        <svg {...p}>
          <rect x="6" y="32" width="24" height="8" rx="4" />
          <path d="M10 32v-8h12v8M22 24l10-12 10 6-4 8M38 26l-6 4" />
        </svg>
      );
    case "crane":
      return (
        <svg {...p}>
          <path d="M14 42V8M8 42h14M14 8h28M14 14l8-6M36 8v14" />
          <rect x="32" y="22" width="8" height="6" rx="1" />
        </svg>
      );
    case "pump":
      return (
        <svg {...p}>
          <circle cx="20" cy="26" r="10" />
          <path d="M30 26h12M20 16V8h-8M42 22v8M20 26l4-4" />
        </svg>
      );
    case "power-tools":
      return (
        <svg {...p}>
          <path d="M6 18h26a4 4 0 014 4v0a4 4 0 01-4 4H6zM36 22h8M14 26l-2 14h8l2-14" />
        </svg>
      );
    default:
      return (
        <svg {...p}>
          <rect x="6" y="6" width="15" height="15" rx="3" />
          <rect x="27" y="6" width="15" height="15" rx="3" />
          <rect x="6" y="27" width="15" height="15" rx="3" />
          <rect x="27" y="27" width="15" height="15" rx="3" />
        </svg>
      );
  }
}
