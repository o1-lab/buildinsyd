import { Fragment } from "react";
import Image from "next/image";
import { Markdown } from "./Markdown";
import { TypedHeadline } from "./TypedHeadline";
import type { Frontmatter } from "@/lib/frontmatter";
import type { Contributor } from "@/lib/github";

type Editor = { name: string; url?: string };

const VISIBLE_LIMIT = 8;

export function Hero({
  frontmatter,
  contributors,
}: {
  frontmatter: Frontmatter;
  contributors: Contributor[];
}) {
  const headline = frontmatter.headline ?? frontmatter.title;
  const editors = mergeEditors(frontmatter.maintainers ?? [], contributors);
  const visible = editors.slice(0, VISIBLE_LIMIT);
  const hidden = Math.max(0, editors.length - visible.length);

  return (
    <header className="relative overflow-hidden border-b border-paper-200">
      {/* Atmospheric backdrop: a colonial-era Sydney engraving washed back
          with sandstone gradients (overall + left-side + bottom-fade) so it
          reads as texture rather than an image asking to be looked at. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <Image
          src="/heritage/sydney-19c.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[65%_38%] opacity-[0.4] mix-blend-multiply"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-paper-50/80 via-paper-50/55 to-paper-50/85" />
        <div className="absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-paper-50 via-paper-50/85 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-paper-50 via-paper-50/40 to-transparent" />
      </div>
      <div className="relative mx-auto max-w-6xl px-6 pb-14 pt-12 md:px-10 md:pb-20 md:pt-20">
        <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="eyebrow text-ink-700">buildinsyd.com</span>
          <span className="hidden h-px w-8 bg-paper-300 md:block" />
          {frontmatter.edition ? (
            <span className="eyebrow">Edition {frontmatter.edition}</span>
          ) : null}
          {frontmatter.lastUpdated ? (
            <span className="eyebrow">Updated {frontmatter.lastUpdated}</span>
          ) : null}
        </div>

        <TypedHeadline
          text={headline}
          className="font-display text-[3.4rem] font-medium leading-[0.95] tracking-[-0.02em] text-ink-900 md:text-[6.5rem]"
          style={{ fontVariationSettings: '"opsz" 144, "SOFT" 30' }}
        />

        {frontmatter.tagline ? (
          <p className="mt-7 max-w-2xl text-xl leading-snug text-ink-700 md:text-2xl">
            {frontmatter.tagline}
          </p>
        ) : null}

        {frontmatter.intro ? (
          <div className="mt-10 max-w-2xl text-lg leading-relaxed text-ink-700">
            <Markdown>{frontmatter.intro}</Markdown>
          </div>
        ) : null}

        <div className="mt-12 flex flex-wrap items-baseline gap-x-6 gap-y-3 border-t border-paper-200 pt-6 text-sm">
          {visible.length > 0 ? (
            <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="eyebrow">Edited by</span>
              <span className="text-ink-800">
                {visible.map((e, i) => (
                  <Fragment key={`${e.name}-${i}`}>
                    {e.url ? (
                      <a
                        href={e.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-paper-300 underline-offset-2 hover:decoration-harbour-400 hover:text-harbour-700"
                      >
                        {e.name}
                      </a>
                    ) : (
                      e.name
                    )}
                    {i < visible.length - 1 ? (
                      <span className="text-ink-400">, </span>
                    ) : null}
                  </Fragment>
                ))}
                {hidden > 0 ? (
                  <span className="text-ink-500"> +{hidden} more</span>
                ) : null}
              </span>
            </span>
          ) : null}
          <span className="hidden h-3 w-px bg-paper-300 md:block" />
          <span className="flex items-baseline gap-2">
            <span className="eyebrow">Open source</span>
            <span className="text-ink-700">
              hit <strong>edit</strong> on any section to suggest a change
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}

/**
 * Maintainers (curated, with hand-written URLs) come first; git contributors
 * follow, deduped by lowercase name match. Imperfect — a contributor whose
 * git name differs from their frontmatter name still slips through — but
 * fine until we have real identity linking.
 */
function mergeEditors(
  maintainers: { name: string; url?: string }[],
  contributors: Contributor[],
): Editor[] {
  const result: Editor[] = [];
  const seen = new Set<string>();
  for (const m of maintainers) {
    const key = m.name.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push({ name: m.name, url: m.url });
  }
  for (const c of contributors) {
    const displayName = c.login ? `@${c.login}` : c.name;
    const key = c.name.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    if (c.login && seen.has(`@${c.login.toLowerCase()}`)) continue;
    seen.add(key);
    if (c.login) seen.add(`@${c.login.toLowerCase()}`);
    result.push({ name: displayName, url: c.url });
  }
  return result;
}
