# Contributing to buildinsyd

This guide is community-maintained. Edits are welcome — the easier the
better.

## The fast path: edit on the website

Hit **Edit** on any section at [buildinsyd.com](https://buildinsyd.com).
A WYSIWYG markdown editor opens, you type, you submit. A pull request opens
against this repo automatically. You can sign with your name or stay
anonymous.

### What we're looking for

- Updated info (new VCs, accelerators, programs, workspaces, cafes, etc.)
- Removed dead links and defunct programs
- Fixed typos or unclear wording
- New sections covering things the guide is missing

### What gets rejected at review

- Promotional / affiliate links
- Listings without sufficient signal (a friend's stealth startup, a one-off event)
- Edits that add or remove content based on personal grievance
- Marketing copy ("the leading platform for…")
- AI-generated filler

The guide is for founders and operators in Sydney. If a recommendation
wouldn't be useful to a stranger arriving in town next week, it probably
doesn't belong.

## How edits flow

1. You edit a section on the site → submit
2. The site opens a pull request against this repo, tagged `[<section-slug>]`
3. A maintainer reviews. Usual turnaround is a few days
4. On merge, the next deploy of the site includes your edit
5. Your contribution shows up in the section's **History** popover and in
   the "Edited by" line on the masthead

## Structural rules (enforced)

- **Don't introduce new top-level (`#` / `##`) headings inside an edit.**
  They'd split the section. Sub-headings (`###`, `####`) are fine.
- **Don't rename existing `##` section headings.** The slug is derived from
  the heading; renaming breaks deep links and detaches per-section commit
  history. Edit the body, leave the heading alone.
- **To add a new section, use "Suggest a new section"** in the contents
  rail. Don't append a `## ` block by editing the section above it.

The submission API rejects edits that violate these — you'll see a clear
error in the modal.

## Adding a new section

Use the **+ Suggest a new section** button in the contents rail (sticky on
the left at desktop sizes). Provide a title and an initial body. The
submission lands as a PR appending a new `## Title` block to the bottom of
the file; a maintainer will reorder it during review if needed.

## Maintainer notes

For local dev setup see [README.md](README.md#running-locally).

When reviewing a PR:

- Check the linked section renders cleanly (look at the diff in the file,
  also worth dropping the branch into a preview deploy)
- Run through the checklist in the PR body
- Squash-merge with a clear subject (the auto-generated `[<slug>] …` is
  usually fine)
- Reorder a new section into the right position before merging

## Reporting an issue

Spotted a bug or want to suggest a structural change? Open an issue on
GitHub. Content corrections should go through the on-site edit flow rather
than issues — that way they leave a trail in the section's history.
