// Splits a city markdown file into ordered sections delimited by `## ` headings.
// `replaceSection` round-trips a single edited body back into the source so PR
// diffs only contain the section that changed.

export type Section = {
  slug: string;
  title: string;
  /** Markdown body below the heading line, NOT including the heading itself. */
  body: string;
  /** Byte offset of the start of the heading line in the source. */
  headingStart: number;
  /** Byte offset of the section's end (start of next heading or EOF). */
  bodyEnd: number;
};

const HEADING_RE = /^##\s+(.+?)\s*$/gm;

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseSections(body: string): Section[] {
  const matches: { title: string; index: number; lineEnd: number }[] = [];
  HEADING_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = HEADING_RE.exec(body)) !== null) {
    matches.push({ title: m[1], index: m.index, lineEnd: m.index + m[0].length });
  }

  return matches.map((cur, i) => {
    const next = matches[i + 1];
    const bodyEnd = next ? next.index : body.length;
    const sectionBody = body
      .slice(cur.lineEnd, bodyEnd)
      .replace(/^\r?\n/, "")
      .replace(/\s+$/, "");
    return {
      slug: slugify(cur.title),
      title: cur.title,
      body: sectionBody,
      headingStart: cur.index,
      bodyEnd,
    };
  });
}

/**
 * Replace a single section's body in the full markdown source. Throws if the
 * slug doesn't exist. Frontmatter and every other section are preserved
 * byte-for-byte so the PR diff is minimal.
 */
export function replaceSection(
  source: string,
  slug: string,
  newBody: string,
): string {
  const { body, bodyOffset } = splitForReplace(source);
  const sections = parseSections(body);
  const section = sections.find((s) => s.slug === slug);
  if (!section) throw new Error(`Section "${slug}" not found in source`);

  const headingLineEnd = body.indexOf("\n", section.headingStart) + 1;
  const before = body.slice(0, section.headingStart);
  const headingLine = body.slice(section.headingStart, headingLineEnd);
  const after = body.slice(section.bodyEnd);
  const trimmed = newBody.replace(/^\r?\n+/, "").replace(/\s+$/, "");

  const rebuilt =
    `${before}${headingLine}\n${trimmed}\n${after.startsWith("\n") ? "" : "\n"}${after}`;

  return source.slice(0, bodyOffset) + rebuilt;
}

function splitForReplace(source: string): { body: string; bodyOffset: number } {
  const fmMatch = source.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  if (!fmMatch) return { body: source, bodyOffset: 0 };
  return {
    body: source.slice(fmMatch[0].length),
    bodyOffset: fmMatch[0].length,
  };
}
