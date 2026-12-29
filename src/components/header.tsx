import Link from "next/link";
import Image from "next/image";
import { getSession } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { MobileNav } from "./mobile-nav";
import { MainNav } from "./main-nav";
import { AppBanner } from "./app-banner";

export async function Header() {
  const user = await getSession();
  return (
    <>
      <AppBanner />
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="container-bp flex h-16 items-center justify-between gap-6">
          {/* Logo and menu together on the left */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex shrink-0 items-center" aria-label="Buildpadi home">
              <Image src="/brand/logo-transparent.png" alt="Buildpadi" width={138} height={32} priority />
            </Link>
            <MainNav />
          </div>
          {/* Account actions on the right: one solid button */}
          <div className="hidden items-center gap-5 lg:flex">
            {user ? (
              <>
                <Link href="/dashboard" className="nav-link text-sm font-medium whitespace-nowrap text-navy-900">
                  {user.name.split(" ")[0]}
                </Link>
                <form action={logout}>
                  <button className="text-sm font-medium whitespace-nowrap text-slate-600 transition hover:text-navy-900">
                    Log out
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login" className="nav-link text-sm font-medium whitespace-nowrap text-navy-900">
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
    </>
  );
}
