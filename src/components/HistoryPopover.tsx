"use client";

import { useEffect, useRef, useState } from "react";

type Commit = {
  sha: string;
  shortSha: string;
  url: string;
  message: string;
  author: { name: string; date: string; avatar?: string; login?: string };
  prNumber?: number;
};

type State =
  | { kind: "closed" }
  | { kind: "loading" }
  | { kind: "loaded"; commits: Commit[] }
  | { kind: "error"; message: string };

export function HistoryPopover({ slug, title }: { slug: string; title: string }) {
  const [state, setState] = useState<State>({ kind: "closed" });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.kind === "closed") return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setState({ kind: "closed" });
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [state.kind]);

  async function open() {
    setState({ kind: "loading" });
    try {
      const res = await fetch(`/api/history?slug=${encodeURIComponent(slug)}`);
      const data = await res.json();
      if (!res.ok) {
        setState({ kind: "error", message: data?.error ?? "Could not load history." });
        return;
      }
      setState({ kind: "loaded", commits: data.commits });
    } catch (err) {
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : "Network error.",
      });
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => (state.kind === "closed" ? open() : setState({ kind: "closed" }))}
        title={`Edit history for ${title}`}
        className="font-mono uppercase tracking-wider text-ink-600 underline decoration-paper-300 decoration-1 underline-offset-4 transition hover:text-harbour-700 hover:decoration-harbour-400"
      >
        history
      </button>
      {state.kind !== "closed" ? (
        <div className="absolute right-0 z-30 mt-3 w-80 rounded-md border border-paper-300 bg-paper-50 p-2 shadow-xl">
          <p className="eyebrow px-2 pb-2 pt-1">Recent edits</p>
          {state.kind === "loading" ? (
            <p className="px-2 py-3 text-sm text-ink-500">Loading…</p>
          ) : null}
          {state.kind === "error" ? (
            <p className="px-2 py-3 text-sm text-red-700">{state.message}</p>
          ) : null}
          {state.kind === "loaded" && state.commits.length === 0 ? (
            <p className="px-2 py-3 text-sm text-ink-500">No edits yet for this section.</p>
          ) : null}
          {state.kind === "loaded" && state.commits.length > 0 ? (
            <ul className="max-h-80 divide-y divide-paper-200 overflow-y-auto">
              {state.commits.map((c) => (
                <li key={c.sha} className="text-sm normal-case tracking-normal">
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded px-2 py-2 hover:bg-paper-200/50"
                  >
                    <div className="line-clamp-2 font-sans font-medium text-ink-900">
                      {c.message}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-500">
                      <span>{c.author.login ? `@${c.author.login}` : c.author.name}</span>
                      <span>·</span>
                      <span>{relativeTime(c.author.date)}</span>
                      {c.prNumber ? (
                        <>
                          <span>·</span>
                          <span>#{c.prNumber}</span>
                        </>
                      ) : null}
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.max(0, now - then);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
