import Link from "next/link";
import Image from "next/image";

export function Footer() {
  return (
    <footer className="mt-20 bg-navy-950 text-navy-100">
      <div className="container-bp grid gap-10 py-12 sm:grid-cols-2 md:grid-cols-4">
        <div className="md:col-span-2">
          <Image src="/brand/logo-light.png" alt="Buildpadi" width={150} height={35} />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-navy-200">
            Nigeria&apos;s construction community. Buy materials, hire verified professionals, pay
            safely and watch your building go up.
          </p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-white">Build</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/marketplace" className="hover:text-white">Buy materials</Link></li>
            <li><Link href="/pros" className="hover:text-white">Find professionals</Link></li>
            <li><Link href="/prices" className="hover:text-white">Price tracker</Link></li>
            <li><Link href="/projects" className="hover:text-white">Track a project</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-white">Grow with us</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/signup?role=supplier" className="hover:text-white">Sell materials</Link></li>
            <li><Link href="/signup?role=pro" className="hover:text-white">List your skills</Link></li>
            <li><Link href="/how-escrow-works" className="hover:text-white">How safe payments work</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-800">
        <p className="container-bp py-5 text-xs text-navy-200">
          © {new Date().getFullYear()} Buildpadi. Built in Nigeria.
        </p>
      </div>
    </footer>
  );
}
