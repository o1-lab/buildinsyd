"use client";

export type ContributorState = {
  name: string;
  contact: string;
  note: string;
  /** Honeypot — should remain empty. */
  website: string;
};

export const emptyContributor: ContributorState = {
  name: "",
  contact: "",
  note: "",
  website: "",
};

/**
 * Optional contributor metadata block used by every submission modal:
 * name, email/handle, reviewer note, plus a hidden honeypot input. Skipping
 * leaves the PR anonymous; filling in name + email lets us attribute the
 * commit to the contributor.
 */
export function ContributorFields({
  value,
  onChange,
  notePlaceholder,
}: {
  value: ContributorState;
  onChange: (next: ContributorState) => void;
  notePlaceholder?: string;
}) {
  function set<K extends keyof ContributorState>(key: K, v: ContributorState[K]) {
    onChange({ ...value, [key]: v });
  }

  return (
    <>
      <details className="rounded-md border border-paper-200 bg-paper-100/50 px-4 py-3 [&[open]>summary]:mb-3">
        <summary className="cursor-pointer list-none text-sm font-medium text-ink-700 marker:hidden">
          <span className="eyebrow">+ Add your details</span>{" "}
          <span className="ml-1 text-ink-500">(optional)</span>
        </summary>
        <p className="mb-3 text-sm text-ink-600">
          Skip this and the PR is anonymous. If you sign with your name we credit
          you in the commit and PR.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="eyebrow mb-1 block">Name</span>
            <input
              value={value.name}
              maxLength={80}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Jane Builder"
              className="w-full rounded-md border border-paper-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-harbour-400 focus:ring-2 focus:ring-harbour-200/50"
            />
          </label>
          <label className="block text-sm">
            <span className="eyebrow mb-1 block">Email or @handle</span>
            <input
              value={value.contact}
              maxLength={120}
              onChange={(e) => set("contact", e.target.value)}
              placeholder="jane@startup.com or @janebuilder"
              className="w-full rounded-md border border-paper-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-harbour-400 focus:ring-2 focus:ring-harbour-200/50"
            />
          </label>
        </div>
        <label className="mt-3 block text-sm">
          <span className="eyebrow mb-1 block">Note for reviewer</span>
          <input
            value={value.note}
            maxLength={500}
            onChange={(e) => set("note", e.target.value)}
            placeholder={
              notePlaceholder ?? "e.g. Removed defunct accelerator, added 2 new VCs."
            }
            className="w-full rounded-md border border-paper-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-harbour-400 focus:ring-2 focus:ring-harbour-200/50"
          />
        </label>
      </details>

      <div
        aria-hidden
        className="absolute h-0 w-0 overflow-hidden opacity-0"
      >
        <label>
          Website (leave empty)
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={value.website}
            onChange={(e) => set("website", e.target.value)}
          />
        </label>
      </div>
    </>
  );
}
