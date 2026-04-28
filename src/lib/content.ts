import { promises as fs } from "node:fs";
import path from "node:path";
import { splitFrontmatter, type Frontmatter } from "./frontmatter";
import { parseSections, type Section } from "./sections";

const CITY = "sydney";

export type CityContent = {
  city: string;
  /** Path of the source file relative to the repo root. Used for PR creation. */
  sourcePath: string;
  frontmatter: Frontmatter;
  sections: Section[];
  /** Raw, unparsed markdown source — useful for the edit API. */
  raw: string;
};

export async function loadCityContent(): Promise<CityContent> {
  const contentDir = process.env.CONTENT_DIR || "content";
  const sourcePath = path.posix.join(contentDir, `${CITY}.md`);
  const absPath = path.join(process.cwd(), sourcePath);
  const raw = await fs.readFile(absPath, "utf8");
  const { data, body } = splitFrontmatter(raw);
  const sections = parseSections(body);
  return { city: CITY, sourcePath, frontmatter: data, sections, raw };
}
