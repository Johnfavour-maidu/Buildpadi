import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasDatabase } from "@/lib/db";
import { getProduct } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { categoryName, tradeName } from "@/lib/constants";
import { formatNaira, whatsappLink } from "@/lib/format";
import { CheckIcon, RatingLine, SetupNotice, VerifiedBadges } from "@/components/ui";
import { OrderForm } from "./order-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Material details" };

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase()) return <SetupNotice />;
  if (!isUuid(id)) notFound();
  const [data, user] = await Promise.all([getProduct(id), getSession()]);
  if (!data) notFound();
  const { product, supplier, badges, rating } = data;

  return (
    <div className="container-bp py-10">
      <Link href="/marketplace" className="text-sm text-slate-500 hover:text-navy-900">← All materials</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-2">
        <div>
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt={product.name} className="card aspect-[4/3] w-full object-cover" />
          ) : (
            <div className="card flex aspect-[4/3] items-center justify-center bg-navy-50 text-navy-600">
              {categoryName(product.category)}
            </div>
          )}
        </div>
        <div>
          <p className="eyebrow">{categoryName(product.category)}</p>
          <h1 className="mt-1 text-2xl font-bold text-navy-900">{product.name}</h1>
          {product.tested && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-leaf-100 bg-leaf-50 px-3 py-1 text-sm font-medium text-leaf-700">
              <CheckIcon /> Lab tested through Buildpadi{product.testedNote ? ` · ${product.testedNote}` : ""}
            </p>
          )}
          <p className="mt-3 text-3xl font-bold text-navy-900">
            {formatNaira(product.priceNaira)} <span className="text-base font-normal text-slate-500">per {product.unit}</span>
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {product.stock > 0 ? `${product.stock.toLocaleString()} ${product.unit}s available` : "Out of stock"}
          </p>
          {product.description && <p className="mt-5 leading-relaxed text-slate-600">{product.description}</p>}
          {product.isSmart && (
            <div className="mt-5 rounded-xl border border-leaf-100 bg-leaf-50 p-4 text-sm">
              <p className="font-semibold text-navy-900">Why it&apos;s smart</p>
              {product.smartBenefit && <p className="mt-1 text-slate-700">{product.smartBenefit}</p>}
              {product.smartSavings && <p className="mt-2 font-medium text-leaf-700">💡 {product.smartSavings}</p>}
              {product.installTrade && (
                <Link href={`/pros?trade=${product.installTrade}`} className="mt-3 inline-block font-semibold text-leaf-700 hover:underline">
                  Find a {tradeName(product.installTrade).toLowerCase()} to install it →
                </Link>
              )}
            </div>
          )}

          <div className="card mt-6 p-5">
            {product.stock > 0 ? (
              user ? (
                <OrderForm productId={product.id} unit={product.unit} price={product.priceNaira} max={product.stock} />
              ) : (
                <div>
                  <p className="text-sm text-slate-600">Log in to order with safe payment.</p>
                  <Link href={`/login?next=/marketplace/${product.id}`} className="btn-primary mt-3 w-full">
                    Log in to order
                  </Link>
                </div>
              )
            ) : (
              <p className="text-sm text-slate-600">This item is out of stock. Contact the supplier for availability.</p>
            )}
          </div>

          <div className="card mt-4 p-5">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Sold by</p>
            <p className="mt-1 font-semibold text-navy-900">{supplier.businessName}</p>
            <p className="text-sm text-slate-500">{supplier.city}{supplier.address ? ` · ${supplier.address}` : ""}</p>
            <div className="mt-2"><RatingLine rating={rating} /></div>
            <div className="mt-3"><VerifiedBadges badges={badges} /></div>
            {user?.id === product.supplierId && !product.tested && (
              <Link href={`/services/quality-testing?product=${product.id}`} className="btn-outline mt-4 w-full">
                Get this product lab-tested
              </Link>
            )}
            {supplier.whatsapp && (
              <a
                href={whatsappLink(supplier.whatsapp, `Hello, I saw "${product.name}" on Buildpadi.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline mt-4 w-full"
              >
                Ask on WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
