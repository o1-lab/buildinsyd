"use client";

import { useEffect, useState } from "react";

export function TypedHeadline({
  text,
  className,
  style,
}: {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const [skip, setSkip] = useState(false);

  // Honour prefers-reduced-motion: render the full string at once, no caret.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setSkip(true);
      setCount(text.length);
      setDone(true);
    }
  }, [text.length]);

  useEffect(() => {
    if (skip) return;
    if (count >= text.length) {
      setDone(true);
      return;
    }
    const prev = text[count - 1];
    const next = text[count];
    let delay = 55 + Math.random() * 65;
    if (count === 0) delay = 320; // brief initial pause so the page paints first
    if (next === " ") delay += 30;
    if (prev && /[.,!?;:]/.test(prev)) delay += 220;
    const t = setTimeout(() => setCount((n) => n + 1), delay);
    return () => clearTimeout(t);
  }, [count, text, skip]);

  return (
    <h1 className={className} style={style} aria-label={text}>
      <span className="relative inline-grid">
        {/* Invisible spacer reserves the final layout box — no shift. */}
        <span className="invisible col-start-1 row-start-1" aria-hidden>
          {text}
        </span>
        <span className="col-start-1 row-start-1" aria-hidden>
          {text.slice(0, count)}
          {!skip ? (
            <span
              className={[
                "ml-[0.03em] inline-block h-[0.78em] w-[0.07em] translate-y-[0.04em] bg-ink-900 align-baseline",
                done ? "animate-caret-blink" : "",
              ].join(" ")}
            />
          ) : null}
        </span>
      </span>
    </h1>
  );
}
