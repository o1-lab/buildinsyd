"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { MDXEditorMethods } from "@mdxeditor/editor";
import { RichEditor } from "./editor/RichEditor";
import {
  ContributorFields,
  emptyContributor,
  type ContributorState,
} from "./ContributorFields";
import { CloseIcon, Spinner } from "./icons";
import { slugify } from "@/lib/sections";
import {
  validateSectionBody,
  validateSectionTitle,
} from "@/lib/validateEdit";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; prUrl: string; prNumber: number; slug: string }
  | { kind: "error"; message: string };

const STARTER_BODY = "Add the first paragraph or list of resources here…";

export function NewSectionModal({ onClose }: { onClose: () => void }) {
  const editorRef = useRef<MDXEditorMethods>(null);
  const [title, setTitle] = useState("");
  const [contributor, setContributor] = useState<ContributorState>(emptyContributor);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && status.kind !== "submitting") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, status.kind]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const titleError = validateSectionTitle(title);
    if (titleError) {
      setStatus({ kind: "error", message: titleError });
      return;
    }
    const body = editorRef.current?.getMarkdown() ?? "";
    if (!body.trim() || body.trim() === STARTER_BODY) {
      setStatus({ kind: "error", message: "Add some content for the new section." });
      return;
    }
    const bodyError = validateSectionBody(body);
    if (bodyError) {
      setStatus({ kind: "error", message: bodyError });
      return;
    }
    setStatus({ kind: "submitting" });
    try {
      const res = await fetch("/api/section", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, ...contributor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ kind: "error", message: data?.error ?? "Something went wrong." });
        return;
      }
      setStatus({
        kind: "success",
        prUrl: data.prUrl,
        prNumber: data.prNumber,
        slug: data.slug,
      });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Network error.",
      });
    }
  }

  const previewSlug = title.trim() ? slugify(title) : "";

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-ink-900/40 px-4 py-8 backdrop-blur-sm md:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget && status.kind !== "submitting") onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Suggest a new section"
        className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-paper-300 bg-paper-50 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-paper-200 px-6 pb-6 pt-5">
          <div>
            <p className="eyebrow">Suggesting a new section</p>
            <h3 className="mt-2 font-display text-2xl font-medium leading-tight tracking-tight text-ink-900">
              Add something the guide is missing.
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={status.kind === "submitting"}
            className="-m-1 rounded p-1 text-ink-500 transition hover:text-ink-900 disabled:opacity-50"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>

        {status.kind === "success" ? (
          <SuccessView
            prUrl={status.prUrl}
            prNumber={status.prNumber}
            onClose={onClose}
          />
        ) : (
          <form onSubmit={submit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <label className="block">
                <span className="eyebrow">Section title</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Mentors and coaches"
                  className="mt-1 w-full rounded-md border border-paper-300 bg-white px-3 py-2 text-base text-ink-900 outline-none focus:border-harbour-400 focus:ring-2 focus:ring-harbour-200/50"
                />
                {previewSlug ? (
                  <p className="mt-1.5 font-mono text-[0.72rem] text-ink-500">
                    will appear as <span className="text-ink-700">#{previewSlug}</span>
                  </p>
                ) : null}
              </label>

              <p className="eyebrow mt-5">Section content</p>
              <p className="mb-3 text-sm text-ink-600">
                What should be in this section? Lists, links, paragraphs.
              </p>
              <div className="mdx-editor-wrapper">
                <RichEditor ref={editorRef} markdown={STARTER_BODY} />
              </div>

              <div className="mt-5">
                <ContributorFields
                  value={contributor}
                  onChange={setContributor}
                  notePlaceholder="Why does the guide need this section?"
                />
              </div>

              {status.kind === "error" ? (
                <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {status.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-200 bg-paper-100/40 px-6 py-4">
              <p className="text-xs text-ink-500">
                Appended to the bottom of the file — maintainers can reorder during review.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={status.kind === "submitting"}
                  className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-700 hover:bg-paper-200/60 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={status.kind === "submitting"}
                  className="inline-flex items-center gap-2 rounded-md bg-ink-900 px-4 py-1.5 text-sm font-medium text-paper-50 transition hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {status.kind === "submitting" ? (
                    <>
                      <Spinner /> Submitting…
                    </>
                  ) : (
                    "Suggest section →"
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modal, document.body);
}

function SuccessView({
  prUrl,
  prNumber,
  onClose,
}: {
  prUrl: string;
  prNumber: number;
  onClose: () => void;
}) {
  return (
    <div className="px-8 py-12 text-center">
      <p className="eyebrow">Pull request #{prNumber} opened</p>
      <h3 className="mt-3 font-display text-3xl font-medium leading-tight tracking-tight text-ink-900">
        Thanks for the suggestion.
      </h3>
      <p className="mx-auto mt-3 max-w-md text-base text-ink-700">
        A maintainer will review your new section. Once merged, it'll show up in
        the contents.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <a
          href={prUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-md bg-ink-900 px-4 py-1.5 text-sm font-medium text-paper-50 hover:bg-ink-800"
        >
          View PR on GitHub →
        </a>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-paper-300 px-4 py-1.5 text-sm font-medium text-ink-700 hover:bg-paper-200/60"
        >
          Close
        </button>
      </div>
    </div>
  );
}
