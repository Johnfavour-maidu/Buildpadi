import Link from "next/link";
import Image from "next/image";
import { getSession } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { MobileNav } from "./mobile-nav";

export const NAV = [
  { href: "/marketplace", label: "Materials" },
  { href: "/equipment", label: "Equipment" },
  { href: "/pros", label: "Find pros" },
  { href: "/plans", label: "House plans" },
  { href: "/jobs", label: "Jobs" },
  { href: "/services", label: "Services" },
];

export async function Header() {
  const user = await getSession();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-bp flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Buildpadi home">
          <Image src="/brand/logo-transparent.png" alt="Buildpadi" width={138} height={32} priority />
        </Link>
        <nav className="hidden items-center gap-5 xl:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="nav-link text-sm font-medium text-slate-600 transition-colors hover:text-navy-900"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 xl:flex">
          {user ? (
            <>
              <Link href="/dashboard" className="text-sm font-medium text-navy-900">
                {user.name.split(" ")[0]}
              </Link>
              <Link href="/projects" className="text-sm text-slate-600 hover:text-navy-900">
                Projects
              </Link>
              <form action={logout}>
                <button className="btn-outline py-2">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-navy-900">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary py-2">
                Join free
              </Link>
            </>
          )}
        </div>
        <MobileNav signedIn={Boolean(user)} />
      </div>
    </header>
  );
}
