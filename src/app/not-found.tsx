import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-bp py-24 text-center">
      <p className="eyebrow">Not found</p>
      <h1 className="mt-2 text-3xl font-bold text-navy-900">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-slate-600">It may have been moved or removed.</p>
      <Link href="/" className="btn-primary mt-6">Back to home</Link>
    </div>
  );
}
