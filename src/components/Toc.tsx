"use client";

import { useEffect, useRef, useState } from "react";
import { NewSectionModal } from "./NewSectionModal";

type TocItem = { slug: string; title: string };

export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(items[0]?.slug ?? null);
  const [suggesting, setSuggesting] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const headings = items
      .map((it) => document.getElementById(it.slug))
      .filter((el): el is HTMLElement => Boolean(el));
    if (headings.length === 0) return;

    // Track which sections are currently intersecting; pick the one closest to the top.
    const visible = new Map<string, number>();
    observerRef.current?.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visible.set(entry.target.id, entry.boundingClientRect.top);
          } else {
            visible.delete(entry.target.id);
          }
        }
        if (visible.size === 0) return;
        const closest = [...visible.entries()].sort((a, b) => a[1] - b[1])[0];
        setActive(closest[0]);
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: [0, 1] },
    );
    for (const h of headings) observerRef.current.observe(h);
    return () => observerRef.current?.disconnect();
  }, [items]);

  return (
    <nav aria-label="Table of contents" className="font-mono">
      <p className="eyebrow mb-4">Contents</p>
      <ol className="flex flex-col gap-2 text-[0.78rem]">
        {items.map((it, i) => {
          const isActive = active === it.slug;
          return (
            <li key={it.slug}>
              <a
                href={`#${it.slug}`}
                className={[
                  "group flex items-baseline gap-3 leading-snug transition",
                  isActive ? "text-ink-900" : "text-ink-500 hover:text-ink-800",
                ].join(" ")}
              >
                <span
                  className={[
                    "tabular-nums tracking-wider",
                    isActive ? "text-harbour-700" : "text-ink-400 group-hover:text-ink-600",
                  ].join(" ")}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={[
                    "font-sans tracking-normal",
                    isActive ? "font-medium" : "font-normal",
                  ].join(" ")}
                >
                  {it.title}
                </span>
              </a>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 border-t border-paper-200 pt-4">
        <button
          type="button"
          onClick={() => setSuggesting(true)}
          className="group flex w-full items-baseline gap-3 text-left text-[0.78rem] leading-snug text-ink-500 transition hover:text-ink-900"
        >
          <span className="tabular-nums tracking-wider text-ink-400 group-hover:text-harbour-700">
            +
          </span>
          <span className="font-sans tracking-normal underline decoration-paper-300 decoration-1 underline-offset-4 transition group-hover:decoration-harbour-400">
            Suggest a new section
          </span>
        </button>
        <p className="ml-[1.4rem] mt-1.5 max-w-[12rem] font-sans text-[0.72rem] leading-snug text-ink-500">
          Spotted a gap? Add what's missing and a maintainer will review it.
        </p>
      </div>

      {suggesting ? <NewSectionModal onClose={() => setSuggesting(false)} /> : null}
    </nav>
  );
}
