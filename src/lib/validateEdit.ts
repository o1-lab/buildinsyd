// Validation for section-body edits. Runs both on the server (security
// boundary) and on the client (immediate feedback). Returns null if the body
// is clean, or a human-readable error message.
//
// The most important rule is rejecting new H1/H2 headings: `replaceSection`
// splices the submitted body verbatim between the section's `##` heading and
// the next `##`, so a stray `## Foo` would split or hijack the section on
// merge. H3/H4 are allowed — they stay inside the section card.

const MAX_BYTES = 64 * 1024;

export function validateSectionBody(body: string): string | null {
  if (typeof body !== "string") return "Edit body must be a string.";
  if (body.trim().length === 0) return "Edit body can't be empty.";
  if (byteLength(body) > MAX_BYTES) {
    return "Edit is too large (over 64KB). Please shorten it.";
  }

  const lines = body.replace(/\r\n/g, "\n").split("\n");
  let inFence = false;
  let fenceChar: "`" | "~" | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    // Track fenced code blocks so headings inside ``` ... ``` are ignored.
    const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const ch = fenceMatch[1][0] as "`" | "~";
      if (!inFence) {
        inFence = true;
        fenceChar = ch;
      } else if (fenceChar === ch) {
        inFence = false;
        fenceChar = null;
      }
      continue;
    }
    if (inFence) continue;

    // ATX H1 / H2: `# Foo`, `## Foo`, with up to 3 leading spaces (CommonMark).
    if (/^ {0,3}#{1,2}\s+\S/.test(line)) {
      const level = line.trim().startsWith("##") ? 2 : 1;
      return level === 2
        ? `Found a "##" heading inside the edit ("${line.trim().slice(0, 60)}"). Top-level sections aren't allowed inside an edit — they'd split the existing section. Use "###" for a sub-section, or open a separate request to add a new top-level section.`
        : `Found a "#" heading inside the edit. There's only one page title; please use "###" for sub-sections.`;
    }

    // Setext underline: `===` (H1) or `---` (H2) directly under a non-blank line.
    // The `---` form must be guarded against the legitimate thematic-break
    // case, which has a blank line above it.
    if (i > 0) {
      const prev = lines[i - 1];
      if (/^ {0,3}={2,}\s*$/.test(line) && prev.trim() !== "") {
        return `Found a setext-style "===" heading. Use "###" for sub-sections instead.`;
      }
      if (/^ {0,3}-{2,}\s*$/.test(line) && prev.trim() !== "") {
        return `Found a setext-style "---" heading underline. To insert a horizontal divider, leave a blank line above the "---". For sub-sections use "###".`;
      }
    }
  }

  return null;
}

function byteLength(s: string): number {
  if (typeof Buffer !== "undefined") return Buffer.byteLength(s, "utf8");
  // Browser fallback
  return new TextEncoder().encode(s).length;
}

/**
 * Validate the *title* of a brand-new section being suggested. Title goes
 * into the file as `## <title>`, so we exclude markdown markers, line
 * breaks, and anything that would create an unintended heading.
 */
export function validateSectionTitle(title: string): string | null {
  const t = title.trim();
  if (!t) return "Please enter a section title.";
  if (t.length < 3) return "Section title must be at least 3 characters.";
  if (t.length > 80) return "Section title must be 80 characters or fewer.";
  if (/[\r\n]/.test(t)) return "Section title can't contain line breaks.";
  if (/^#/.test(t)) return "Section title can't start with #.";
  if (/[*_`<>]/.test(t)) {
    return "Use plain text in the section title (no *, _, `, < or >).";
  }
  return null;
}
