"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Cards, headings and marked blocks fade up as they scroll into view, on every page.
// Things already on screen when the page loads are left alone, so nothing flickers.
const SELECTOR = "main .card, main h2, main [data-reveal]";

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.classList.add("reveal-in");
          io.unobserve(el);
          // Drop the stagger delay afterwards so hover effects stay snappy.
          window.setTimeout(() => (el.style.transitionDelay = ""), 900);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const prepare = () => {
      const els = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR)).filter(
        (el) => !el.dataset.revealReady,
      );
      for (const el of els) {
        el.dataset.revealReady = "1";
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) continue; // already visible
        const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
        const index = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = `${Math.min(index % 8, 6) * 70}ms`;
        el.classList.add("reveal");
        io.observe(el);
      }
    };

    prepare();
    const main = document.querySelector("main");
    const mo = new MutationObserver(() => prepare());
    if (main) mo.observe(main, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
