import Link from "next/link";
import Image from "next/image";
import { getSession } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { MobileNav } from "./mobile-nav";
import { MainNav } from "./main-nav";

export function AppButton({ className = "" }: { className?: string }) {
  return (
    <Link href="/app" className={`btn-navy py-2 whitespace-nowrap ${className}`}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="6" y="2" width="12" height="20" rx="2.5" />
        <path d="M12 8v6M9 11l3 3 3-3M10.5 18.5h3" />
      </svg>
      Get the app
    </Link>
  );
}

export async function Header() {
  const user = await getSession();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-bp flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Buildpadi home">
          <Image src="/brand/logo-transparent.png" alt="Buildpadi" width={138} height={32} priority />
        </Link>
        <MainNav />
        <div className="hidden items-center gap-2 xl:flex">
          <AppButton />
          {user ? (
            <>
              <Link href="/dashboard" className="nav-link rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap text-navy-900">
                {user.name.split(" ")[0]}
              </Link>
              <form action={logout}>
                <button className="btn-outline py-2">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="nav-link rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap text-navy-900">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary py-2 whitespace-nowrap">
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
