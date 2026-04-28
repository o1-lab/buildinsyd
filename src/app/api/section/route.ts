import { NextResponse } from "next/server";
import { loadCityContent } from "@/lib/content";
import { slugify } from "@/lib/sections";
import {
  validateSectionBody,
  validateSectionTitle,
} from "@/lib/validateEdit";
import {
  formatCredit,
  looksLikeEmail,
  preflight,
  truncate,
} from "@/lib/submission";
import {
  GitHubNotConfiguredError,
  getGitHubConfig,
  openEditPR,
  readFileFromRepo,
} from "@/lib/github";

export const runtime = "nodejs";

type NewSectionPayload = {
  title?: string;
  body?: string;
  name?: string;
  contact?: string;
  note?: string;
  website?: string;
};

export async function POST(req: Request) {
  let payload: NewSectionPayload;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const guarded = preflight(req, payload);
  if (guarded) return guarded;

  const title = (payload.title ?? "").trim();
  const body = payload.body ?? "";
  const name = (payload.name ?? "").trim().slice(0, 80);
  const contact = (payload.contact ?? "").trim().slice(0, 120);
  const note = (payload.note ?? "").trim().slice(0, 500);

  const titleError = validateSectionTitle(title);
  if (titleError) return NextResponse.json({ error: titleError }, { status: 400 });
  const bodyError = validateSectionBody(body);
  if (bodyError) return NextResponse.json({ error: bodyError }, { status: 400 });

  const { sourcePath } = await loadCityContent();
  const newSlug = slugify(title);

  let cfg;
  try {
    cfg = getGitHubConfig();
  } catch (err) {
    if (err instanceof GitHubNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  // Collision-check against the live file rather than the local copy, so the
  // race between a recent merge and the next deploy can't shadow a real clash.
  const fresh = await readFileFromRepo(cfg, sourcePath);
  const existingSlugs = [...fresh.content.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) =>
    slugify(m[1]),
  );
  if (existingSlugs.includes(newSlug)) {
    return NextResponse.json(
      {
        error: `A section called "${title}" already exists. Hit "Edit" on that one instead, or pick a different title.`,
      },
      { status: 409 },
    );
  }

  const trimmedBody = body.replace(/^\r?\n+/, "").replace(/\s+$/, "");
  const newContent =
    fresh.content.replace(/\s+$/, "") + `\n\n## ${title}\n\n${trimmedBody}\n`;

  const credit = formatCredit(name, contact);
  const prTitle = `[${newSlug}] Add new section: ${truncate(title, 60)}`;
  const commitMessage = [
    `[${newSlug}] Add new section "${title}"`,
    "",
    note || `Community-suggested new section: ${title}.`,
    "",
    credit ? `Submitted by: ${credit}` : "Submitted anonymously via buildinsyd.com.",
  ].join("\n");

  const prBody = [
    `## Summary`,
    ``,
    `Proposes a new top-level section: **${title}**.`,
    ``,
    `It will appear in the page TOC as \`#${newSlug}\` after merging. Currently appended to the end of the file — feel free to move it to a more appropriate position before merging.`,
    ``,
    note ? `**Reviewer note:** ${note}` : `_No additional note from contributor._`,
    ``,
    `## Submitted by`,
    ``,
    credit ? `- ${credit}` : `- Anonymous (via the public edit form)`,
    ``,
    `## Review checklist`,
    ``,
    `- [ ] Section is genuinely new and not a duplicate`,
    `- [ ] Title is on-brand and not promotional`,
    `- [ ] Content is accurate and not promotional spam`,
    `- [ ] Position in the file makes sense (consider moving)`,
    `- [ ] No PII or non-public info disclosed`,
  ].join("\n");

  const branchName = `new-section/${newSlug}-${Date.now().toString(36)}`;

  try {
    const { prUrl, prNumber } = await openEditPR(cfg, {
      filePath: sourcePath,
      newContent,
      branchName,
      commitMessage,
      prTitle,
      prBody,
      ...(name && looksLikeEmail(contact)
        ? { authorName: name, authorEmail: contact }
        : {}),
    });
    return NextResponse.json({ prUrl, prNumber, slug: newSlug });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `GitHub API error: ${err.message}`
            : "Failed to create pull request.",
      },
      { status: 500 },
    );
  }
}
