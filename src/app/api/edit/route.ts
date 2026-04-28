import { NextResponse } from "next/server";
import { loadCityContent } from "@/lib/content";
import { replaceSection } from "@/lib/sections";
import { validateSectionBody } from "@/lib/validateEdit";
import {
  firstLine,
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

type EditPayload = {
  slug?: string;
  body?: string;
  name?: string;
  contact?: string;
  note?: string;
  /** Honeypot — should be empty for real submissions. */
  website?: string;
};

export async function POST(req: Request) {
  let payload: EditPayload;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const guarded = preflight(req, payload);
  if (guarded) return guarded;

  const slug = (payload.slug ?? "").trim();
  const body = payload.body ?? "";
  const name = (payload.name ?? "").trim().slice(0, 80);
  const contact = (payload.contact ?? "").trim().slice(0, 120);
  const note = (payload.note ?? "").trim().slice(0, 500);

  if (!slug) return NextResponse.json({ error: "Missing slug." }, { status: 400 });

  const validationError = validateSectionBody(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const { sourcePath, sections } = await loadCityContent();
  const section = sections.find((s) => s.slug === slug);
  if (!section) return NextResponse.json({ error: "Unknown section." }, { status: 404 });

  let cfg;
  try {
    cfg = getGitHubConfig();
  } catch (err) {
    if (err instanceof GitHubNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  // Build the new file from the *current* repo state, not the deployed copy —
  // a stale deploy could otherwise reintroduce content that's already been merged.
  const fresh = await readFileFromRepo(cfg, sourcePath);
  let newContent: string;
  try {
    newContent = replaceSection(fresh.content, slug, body);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not apply edit." },
      { status: 500 },
    );
  }

  if (newContent === fresh.content) {
    return NextResponse.json({ error: "No changes detected." }, { status: 400 });
  }

  const credit = formatCredit(name, contact);
  const prTitle = `[${slug}] ${truncate(firstLine(body), 60) || `Edit ${section.title}`}`;
  const commitMessage = [
    `[${slug}] Update "${section.title}"`,
    "",
    note || `Community-submitted edit to the ${section.title} section.`,
    "",
    credit ? `Submitted by: ${credit}` : "Submitted anonymously via buildinsyd.com.",
  ].join("\n");

  const prBody = [
    `## Summary`,
    ``,
    `Edit to the **${section.title}** section, submitted via the buildinsyd.com edit form.`,
    ``,
    note ? `**Reviewer note:** ${note}` : `_No additional note from contributor._`,
    ``,
    `## Submitted by`,
    ``,
    credit ? `- ${credit}` : `- Anonymous (via the public edit form)`,
    ``,
    `## Review checklist`,
    ``,
    `- [ ] Content is accurate and not promotional spam`,
    `- [ ] Links are reachable and not affiliate / referral`,
    `- [ ] No PII or non-public info disclosed`,
    `- [ ] Formatting renders cleanly`,
  ].join("\n");

  const branchName = `edit/${slug}-${Date.now().toString(36)}`;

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
    return NextResponse.json({ prUrl, prNumber });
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
