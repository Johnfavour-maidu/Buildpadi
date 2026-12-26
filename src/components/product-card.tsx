import Link from "next/link";
import { categoryName } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { CheckIcon } from "@/components/ui";
import { ProductImage } from "@/components/product-image";

export type ProductCardData = {
  id: string;
  name: string;
  category: string;
  unit: string;
  priceNaira: number;
  stock: number;
  imageUrl: string | null;
  tested: boolean;
  isSmart: boolean;
  supplierName: string;
  city: string;
  supplierVerified: boolean;
};

/** A store-style product tile: photo, badges, price, supplier and an order button. */
export function ProductCard({ p }: { p: ProductCardData }) {
  return (
    <Link href={`/marketplace/${p.id}`} className="card group flex flex-col overflow-hidden">
      <div className="relative">
        <ProductImage src={p.imageUrl} category={p.category} alt={p.name} />
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {p.tested && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-leaf-700 shadow-sm">
              <CheckIcon /> Lab tested
            </span>
          )}
          {p.isSmart && (
            <span className="rounded-full bg-leaf-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">⚡ Smart</span>
          )}
        </div>
        {p.stock > 0 && p.stock < 20 && (
          <span className="absolute top-3 right-3 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-navy-900 shadow-sm">
            Only {p.stock} left
          </span>
        )}
        {p.stock === 0 && (
          <span className="absolute top-3 right-3 rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white">Out of stock</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">{categoryName(p.category)}</p>
        <p className="mt-1 line-clamp-2 font-semibold text-navy-900">{p.name}</p>
        <p className="mt-2 text-xl font-bold text-navy-900">
          {formatNaira(p.priceNaira)} <span className="text-sm font-normal text-slate-500">/ {p.unit}</span>
        </p>
        <div className="mt-2 flex items-center gap-1 truncate text-xs text-slate-500">
          {p.supplierVerified && <span className="text-leaf-600"><CheckIcon /></span>}
          <span className="truncate">{p.supplierName}</span>
          <span>· {p.city}</span>
        </div>
        <span className="mt-4 inline-flex items-center justify-center gap-1 rounded-full border-2 border-navy-900/10 px-4 py-2 text-sm font-semibold text-navy-900 transition duration-200 group-hover:border-leaf-500 group-hover:bg-leaf-500 group-hover:text-white">
          View &amp; order
          <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
        </span>
      </div>
    </Link>
  );
}
