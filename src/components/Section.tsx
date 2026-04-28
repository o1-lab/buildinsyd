"use client";

import { useState } from "react";
import { Markdown } from "./Markdown";
import { EditModal } from "./EditModal";
import { HistoryPopover } from "./HistoryPopover";
import type { Section as SectionT } from "@/lib/sections";

export function Section({
  section,
  index,
}: {
  section: SectionT;
  index: number;
}) {
  const [editing, setEditing] = useState(false);
  const num = String(index + 1).padStart(2, "0");

  return (
    <article
      id={section.slug}
      className="group/section relative scroll-mt-24 border-t border-paper-200 pt-12 first:border-t-0 first:pt-0 md:pt-20"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <a href={`#${section.slug}`} className="eyebrow no-underline hover:text-harbour-700">
          §{num} &nbsp;·&nbsp; {section.title}
        </a>
        <div className="flex items-center gap-3 text-xs text-ink-500 opacity-0 transition-opacity group-hover/section:opacity-100 focus-within:opacity-100">
          <HistoryPopover slug={section.slug} title={section.title} />
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="font-mono uppercase tracking-wider text-ink-600 underline decoration-paper-300 decoration-1 underline-offset-4 transition hover:text-harbour-700 hover:decoration-harbour-400"
          >
            edit
          </button>
        </div>
      </div>

      <h2
        className="mb-7 max-w-3xl text-balance font-display text-3xl font-medium leading-[1.05] tracking-[-0.01em] text-ink-900 md:text-5xl"
        style={{ fontVariationSettings: '"opsz" 96, "SOFT" 50' }}
      >
        <a href={`#${section.slug}`} className="no-underline">
          {section.title}
        </a>
      </h2>

      <div className="max-w-2xl">
        <Markdown>{section.body}</Markdown>
      </div>

      {editing ? (
        <EditModal
          slug={section.slug}
          title={section.title}
          initialBody={section.body}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </article>
  );
}
