// Minimal YAML-ish frontmatter parser. We control the markdown source, so we
// support exactly the keys we use in content/sydney.md: scalar strings, block
// scalars (`|`), and a list of `{name, url}` objects.
//
// We deliberately avoid pulling in `gray-matter` to keep the dep tree small.

export type Maintainer = { name: string; url?: string };

export type Frontmatter = {
  title: string;
  headline?: string;
  tagline?: string;
  intro?: string;
  maintainers?: Maintainer[];
  edition?: string;
  lastUpdated?: string;
};

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function splitFrontmatter(source: string): {
  data: Frontmatter;
  body: string;
} {
  const match = source.match(FM_RE);
  if (!match) return { data: { title: "Untitled" }, body: source };
  const yaml = match[1];
  const body = source.slice(match[0].length);
  return { data: parseYaml(yaml), body };
}

function parseYaml(yaml: string): Frontmatter {
  const lines = yaml.split(/\r?\n/);
  const data: Record<string, unknown> = {};
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) {
      i += 1;
      continue;
    }
    const topMatch = line.match(/^([a-zA-Z][a-zA-Z0-9_]*):\s*(.*)$/);
    if (!topMatch) {
      i += 1;
      continue;
    }
    const [, key, rest] = topMatch;

    if (rest === "|") {
      // Block scalar: take indented lines below until indent drops.
      const collected: string[] = [];
      i += 1;
      let baseIndent: number | null = null;
      while (i < lines.length) {
        const next = lines[i];
        if (next.trim() === "") {
          collected.push("");
          i += 1;
          continue;
        }
        const indent = next.match(/^(\s*)/)?.[1].length ?? 0;
        if (baseIndent === null) baseIndent = indent;
        if (indent < (baseIndent ?? 0)) break;
        collected.push(next.slice(baseIndent ?? 0));
        i += 1;
      }
      // Trim trailing empty lines.
      while (collected.length && collected[collected.length - 1] === "") {
        collected.pop();
      }
      data[key] = collected.join("\n");
      continue;
    }

    if (rest === "") {
      // Could be a list of objects on subsequent lines.
      const list: Record<string, string>[] = [];
      i += 1;
      while (i < lines.length) {
        const next = lines[i];
        const itemMatch = next.match(/^\s+-\s+([a-zA-Z][a-zA-Z0-9_]*):\s*(.+)$/);
        if (!itemMatch) {
          if (next.trim() === "") {
            i += 1;
            continue;
          }
          // Continuation of an existing list item: `      url: ...`
          const contMatch = next.match(/^\s+([a-zA-Z][a-zA-Z0-9_]*):\s*(.+)$/);
          if (contMatch && list.length) {
            list[list.length - 1][contMatch[1]] = stripQuotes(contMatch[2]);
            i += 1;
            continue;
          }
          break;
        }
        list.push({ [itemMatch[1]]: stripQuotes(itemMatch[2]) });
        i += 1;
      }
      data[key] = list;
      continue;
    }

    data[key] = stripQuotes(rest);
    i += 1;
  }

  return data as unknown as Frontmatter;
}

function stripQuotes(s: string): string {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}
