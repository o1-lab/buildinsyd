# buildinsyd.com

A community-maintained guide to Sydney's startup ecosystem. The whole site is
a single page rendered from [`content/sydney.md`](content/sydney.md). Anyone
can hit **Edit** on a section to open a pull request — that's the entire
contribution flow.

> **Sister sites:** `buildinmelb.com`, `buildinbris.com`, `buildinaus.com`.
> Each is its own repo so each city can riff on theme and content; the
> mechanics here (markdown parser, edit flow, GitHub PR API, history) are
> intended to be lifted between them.

## Contributing

You don't need to clone the repo. On [buildinsyd.com](https://buildinsyd.com):

- Hit **Edit** on any section to suggest a change. A pull request opens
  against this repo. Sign with your name or stay anonymous.
- Use the **+ Suggest a new section** link in the contents rail to propose
  something the guide is missing.

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the review checklist and how
edits flow from the website to a merged PR.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** for styling
- **Fraunces** (display) + **Inter** (body) + **JetBrains Mono** via `next/font`
- **`react-markdown`** + **`remark-gfm`** for rendering markdown to JSX
- **`@mdxeditor/editor`** for the WYSIWYG section editor
- **`@octokit/rest`** for opening PRs and reading commit history

## Running locally

```bash
git clone https://github.com/<owner>/buildinsyd.git
cd buildinsyd
npm install
cp .env.example .env.local   # optional — see below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The page renders without any GitHub configuration. The Edit, Suggest, and
History features require credentials set in `.env.local`:

| Variable               | Purpose                                                            |
| ---------------------- | ------------------------------------------------------------------ |
| `GITHUB_OWNER`         | User/org that owns the repo                                        |
| `GITHUB_REPO`          | Repo name (e.g. `buildinsyd`)                                      |
| `GITHUB_BASE_BRANCH`   | Branch PRs target (default `main`)                                 |
| `GITHUB_TOKEN`         | PAT scoped to this repo with `Contents: write` + `Pull requests: write` |
| `CONTENT_DIR`          | Where the markdown lives (default `content`)                       |

> Anyone with the public URL can post to `/api/edit` and `/api/section`, so
> use a **fine-grained** PAT scoped to **this repo only** with the minimum
> permissions above. Submissions are rate-limited per IP and gated by a
> honeypot, but the token itself should still be tightly scoped.

### Scripts

| Command            | What it does                       |
| ------------------ | ---------------------------------- |
| `npm run dev`      | Start the dev server               |
| `npm run build`    | Production build                   |
| `npm run start`    | Run the production build           |
| `npm run lint`     | Lint with Next's ESLint config     |
| `npm run typecheck`| `tsc --noEmit`                     |

## How it works

### Edits → pull requests

1. User clicks **Edit** on a section. A modal opens with a WYSIWYG editor
   pre-filled with the section's markdown.
2. User edits, optionally fills in name + contact + reviewer note, hits
   submit. The body is validated client-side (no `##` headings — they'd
   split the section).
3. `POST /api/edit` revalidates the body server-side, then uses Octokit to:
   - Read the *current* `content/sydney.md` from the default branch (so a
     stale deploy doesn't reintroduce already-merged content)
   - Splice in the new section body
   - Create a branch, commit, and open a pull request
4. The commit subject is tagged `[<section-slug>]` so per-section history
   works without a separate index. The PR body lists the contributor (or
   "Anonymous") and a reviewer checklist.
5. A maintainer reviews and merges. The next deploy includes the change.

### Suggested new sections

Same shape, different endpoint (`POST /api/section`). The submitted title is
slug-checked against the live file (so two people can't independently create
the same section), and the new `## Title` block is appended to the end of
the file. Maintainers reorder during PR review.

### Per-section history

`GET /api/history?slug=<section-slug>` lists commits that touched the
content file whose subject contains `[<slug>]`. No database — git is the
source of truth.

### Spam guards

- **Honeypot** — a hidden `website` form field. Bots fill it; humans don't.
  Fills are silently treated as success without opening a PR.
- **Per-IP rate limit** — 5 submissions / 10 min and 20 / day, in-memory,
  per server instance. No external dependency. Drop in Cloudflare Turnstile
  if abuse outpaces this.

## Project layout

```
content/sydney.md              # source of truth — the guide itself
public/heritage/               # static images served at /heritage/*

src/
  app/
    page.tsx                   # renders Hero + section column + TOC
    layout.tsx                 # font loading + <html> shell
    globals.css                # palette + editorial type + MDXEditor theme
    api/edit/route.ts          # POST — section-body edit PR
    api/section/route.ts       # POST — new-section PR
    api/history/route.ts       # GET  — per-section commit feed
  components/
    Hero.tsx                   # masthead, contributors, edition label
    Section.tsx                # one section, with Edit + History affordances
    Toc.tsx                    # sticky contents rail with scrollspy
    EditModal.tsx              # section-edit modal (portal)
    NewSectionModal.tsx        # suggest-a-section modal (portal)
    HistoryPopover.tsx         # per-section commit feed UI
    ContributorFields.tsx      # shared name/email/note + honeypot inputs
    TypedHeadline.tsx          # typewriter hero headline
    Markdown.tsx, Footer.tsx, icons.tsx
    editor/
      RichEditor.tsx           # SSR-safe MDXEditor wrapper (next/dynamic)
      InitializedMDXEditor.tsx # plugin + toolbar config
  lib/
    content.ts                 # loads + parses content/sydney.md
    frontmatter.ts             # YAML-ish parser (no gray-matter dep)
    sections.ts                # split / replace by H2 heading
    github.ts                  # Octokit wrappers (read, PR, contributors, history)
    validateEdit.ts            # server + client edit validation rules
    rateLimit.ts               # in-memory per-IP limiter
    submission.ts              # preflight + shared PR formatters
```

## Notes on stable section slugs

Slugs are derived from `## ` heading text (`Active VCs in Sydney` →
`active-vcs-in-sydney`). **Renaming a heading breaks deep links and
detaches per-section commit history.** When in doubt, edit the body and
leave the heading alone.

## License

[MIT](LICENSE) for the code. Contributions to `content/sydney.md` are made
under the same licence — by submitting a PR you agree to this.
