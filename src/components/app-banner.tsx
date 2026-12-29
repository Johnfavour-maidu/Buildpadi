"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "bp_app_banner_closed";

/** Slim "install the app" bar, shown on phones only and easy to dismiss. */
export function AppBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let closed = false;
    try {
      closed = localStorage.getItem(KEY) === "1";
    } catch {}
    const installed = window.matchMedia("(display-mode: standalone)").matches;
    if (!closed && !installed && window.location.pathname !== "/app") setShow(true);
  }, []);
  if (!show) return null;
  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };
  return (
    <div className="anim-down flex items-center gap-3 bg-navy-900 px-4 py-2 text-white md:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" className="h-8 w-8 rounded-lg" />
      <p className="min-w-0 flex-1 text-xs leading-tight">
        <span className="block font-semibold">Buildpadi on your phone</span>
        <span className="text-navy-200">Track your build in one tap</span>
      </p>
      <Link href="/app" onClick={close} className="rounded-full bg-leaf-500 px-3 py-1.5 text-xs font-semibold transition active:scale-95">
        Get the app
      </Link>
      <button onClick={close} aria-label="Close" className="rounded-full p-1 text-navy-200 transition hover:text-white">
        ✕
      </button>
    </div>
  );
}
