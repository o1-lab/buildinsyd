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
import { validateSectionBody } from "@/lib/validateEdit";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; prUrl: string; prNumber: number }
  | { kind: "error"; message: string };

export function EditModal({
  slug,
  title,
  initialBody,
  onClose,
}: {
  slug: string;
  title: string;
  initialBody: string;
  onClose: () => void;
}) {
  const editorRef = useRef<MDXEditorMethods>(null);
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
    const body = editorRef.current?.getMarkdown() ?? initialBody;
    if (body.trim() === initialBody.trim()) {
      setStatus({ kind: "error", message: "No changes to submit." });
      return;
    }
    const validationError = validateSectionBody(body);
    if (validationError) {
      setStatus({ kind: "error", message: validationError });
      return;
    }
    setStatus({ kind: "submitting" });
    try {
      const res = await fetch("/api/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, body, ...contributor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ kind: "error", message: data?.error ?? "Something went wrong." });
        return;
      }
      setStatus({ kind: "success", prUrl: data.prUrl, prNumber: data.prNumber });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Network error.",
      });
    }
  }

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
        aria-label={`Edit ${title}`}
        className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-paper-300 bg-paper-50 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-paper-200 px-6 pb-6 pt-5">
          <div>
            <p className="eyebrow">Suggesting an edit to</p>
            <h3 className="mt-2 font-display text-2xl font-medium leading-tight tracking-tight text-ink-900">
              {title}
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
          <SuccessView prUrl={status.prUrl} prNumber={status.prNumber} onClose={onClose} />
        ) : (
          <form onSubmit={submit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <p className="eyebrow mb-2">Your edit</p>
              <p className="mb-3 text-sm text-ink-600">
                Edit the section content below. Use the toolbar or shortcuts:
                <Kbd>⌘B</Kbd> bold, <Kbd>⌘I</Kbd> italic, <Kbd>⌘K</Kbd> link.
              </p>
              <div className="mdx-editor-wrapper">
                <RichEditor ref={editorRef} markdown={initialBody} />
              </div>

              <div className="mt-5">
                <ContributorFields value={contributor} onChange={setContributor} />
              </div>

              {status.kind === "error" ? (
                <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {status.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-200 bg-paper-100/40 px-6 py-4">
              <p className="text-xs text-ink-500">
                Submitting opens a pull request. Maintainers merge once vetted.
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
                    "Submit edit →"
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
        Thanks for the edit.
      </h3>
      <p className="mx-auto mt-3 max-w-md text-base text-ink-700">
        A maintainer will review your suggestion. Once merged, your edit goes live.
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

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="mx-1 rounded border border-paper-300 bg-white px-1 font-mono text-[0.7rem]">
      {children}
    </kbd>
  );
}
