"use client";

import dynamic from "next/dynamic";
import { forwardRef } from "react";
import type { MDXEditorMethods, MDXEditorProps } from "@mdxeditor/editor";

const Editor = dynamic(() => import("./InitializedMDXEditor"), {
  ssr: false,
  loading: () => (
    <div className="rounded-md border border-paper-300 bg-white px-4 py-6 text-sm text-ink-500">
      Loading editor…
    </div>
  ),
});

export const RichEditor = forwardRef<MDXEditorMethods, MDXEditorProps>(
  function RichEditor(props, ref) {
    return <Editor {...props} editorRef={ref} />;
  },
);
