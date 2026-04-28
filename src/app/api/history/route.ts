import { NextResponse } from "next/server";
import { loadCityContent } from "@/lib/content";
import {
  GitHubNotConfiguredError,
  getGitHubConfig,
  listSectionCommits,
} from "@/lib/github";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = (url.searchParams.get("slug") ?? "").trim();
  if (!slug) return NextResponse.json({ error: "Missing slug." }, { status: 400 });

  const { sourcePath, sections } = await loadCityContent();
  if (!sections.find((s) => s.slug === slug)) {
    return NextResponse.json({ error: "Unknown section." }, { status: 404 });
  }

  let cfg;
  try {
    cfg = getGitHubConfig();
  } catch (err) {
    if (err instanceof GitHubNotConfiguredError) {
      // Don't 500 here — history is a non-critical UI affordance. Return empty.
      return NextResponse.json({ commits: [], notConfigured: true });
    }
    throw err;
  }

  try {
    const commits = await listSectionCommits(cfg, { filePath: sourcePath, slug });
    return NextResponse.json({ commits });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `GitHub API error: ${err.message}`
            : "Failed to fetch history.",
      },
      { status: 500 },
    );
  }
}
