import type { Metadata } from "next";
import { InstallButton } from "./install-button";

export const metadata: Metadata = { title: "Get the Buildpadi app" };

const STEPS = {
  android: {
    title: "Android (Chrome)",
    steps: ["Open buildpadi in Chrome.", "Tap the ⋮ menu at the top right.", "Tap “Install app” or “Add to Home screen”.", "Tap Install. Buildpadi appears with your other apps."],
  },
  ios: {
    title: "iPhone and iPad (Safari)",
    steps: ["Open buildpadi in Safari.", "Tap the Share button (the square with an arrow).", "Scroll down and tap “Add to Home Screen”.", "Tap Add. Buildpadi appears on your home screen."],
  },
  desktop: {
    title: "Computer (Chrome or Edge)",
    steps: ["Open buildpadi in Chrome or Edge.", "Click the install icon at the right of the address bar.", "Click Install. Buildpadi opens in its own window."],
  },
};

export default function AppPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-leaf-500/25 blur-3xl" />
        <div className="container-bp relative grid items-center gap-10 py-14 md:grid-cols-2">
          <div>
            <p className="anim-up eyebrow !text-leaf-500">The Buildpadi app</p>
            <h1 className="anim-up delay-1 mt-2 text-3xl font-bold md:text-4xl">Your whole build, one tap away</h1>
            <p className="anim-up delay-2 mt-4 max-w-lg text-navy-100">
              Install Buildpadi on your phone to order materials, rent machines, chat with your builder and
              see site photos the moment they&apos;re posted. It takes a few seconds, works on any phone and
              uses very little storage.
            </p>
            <div className="anim-up delay-3 mt-8">
              <InstallButton />
            </div>
            <p className="anim-up delay-4 mt-4 text-sm text-navy-200">
              Play Store and App Store versions are on the way. Installing now gives you the same Buildpadi.
            </p>
          </div>
          <div className="anim-in delay-2 mx-auto">
            <div className="anim-float relative h-[420px] w-[210px] rounded-[2.2rem] border-[6px] border-navy-700 bg-white p-3 shadow-2xl shadow-black/40">
              <div className="mx-auto h-1.5 w-16 rounded-full bg-slate-200" />
              <div className="mt-4 flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/icon-192.png" alt="" className="h-8 w-8 rounded-lg" />
                <span className="text-sm font-bold text-navy-900">Buildpadi</span>
              </div>
              <div className="mt-4 space-y-2">
                {["Cement delivered ✓", "₦480,000 held safely", "New site photo · 10:42", "Tiler starts Monday"].map((t, i) => (
                  <div key={t} className="anim-up rounded-xl border border-slate-200 p-2.5 text-xs text-navy-900" style={{ animationDelay: `${0.5 + i * 0.25}s` }}>
                    {t}
                  </div>
                ))}
              </div>
              <div className="absolute inset-x-3 bottom-3 rounded-xl bg-leaf-500 py-2 text-center text-xs font-semibold text-white">Track my build</div>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-slate-50">
        <div className="container-bp py-12">
          <h2 className="text-2xl font-bold text-navy-900">How to install</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {(Object.keys(STEPS) as (keyof typeof STEPS)[]).map((k) => (
              <div key={k} id={k} className="card scroll-mt-24 p-6">
                <h3 className="font-semibold text-navy-900">{STEPS[k].title}</h3>
                <ol className="mt-3 space-y-2 text-sm text-slate-600">
                  {STEPS[k].steps.map((s, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf-50 text-xs font-bold text-leaf-700">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
