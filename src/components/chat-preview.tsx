"use client";

import { useState } from "react";

/**
 * A static preview of the DocChat product for the landing page.
 * The numbered citations can be clicked to show the source text,
 * the same way the real chat will work in Phase 4.
 */

const documents = [
  "Harbor Lane - Tenant Handbook.pdf",
  "Harbor Lane - Fees and Pricing.pdf",
  "Harbor Lane - Maintenance FAQ.pdf",
];

// Each source is split into before / match / after, so the part of the
// source that supports the answer can be highlighted.
const sources = {
  1: {
    document: documents[1],
    path: "Fees & Pricing › 4. Pet Fees",
    before: "Dog: pet deposit (refundable) ",
    match: "$300, monthly pet rent $35",
    after: ". Maximum 2 pets per apartment. Dogs up to 50 lbs each.",
  },
  2: {
    document: documents[0],
    path: "Tenant Handbook › 4. Pets",
    before: "Each dog may weigh up to 50 lbs when fully grown. ",
    match:
      "Every pet must be registered with the office before it moves in, with a photo and proof of current rabies vaccination.",
    after: "",
  },
} as const;

type SourceNumber = keyof typeof sources;

export function ChatPreview() {
  // Which citation's source is open. Starts on [2] so visitors see the idea right away.
  const [open, setOpen] = useState<SourceNumber | null>(2);

  function toggle(n: SourceNumber) {
    setOpen((current) => (current === n ? null : n));
  }

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      {/* Window bar */}
      <div className="flex h-12 items-center justify-between border-b border-line px-4">
        <p className="truncate text-sm font-medium">Harbor Lane Property Management</p>
        <p className="shrink-0 text-xs text-ink-3">3 documents</p>
      </div>

      <div className="grid md:grid-cols-[240px_1fr]">
        {/* Document list */}
        <aside className="hidden border-r border-line bg-surface p-3 md:block">
          <p className="px-2 pb-2 text-xs font-medium text-ink-3">Documents</p>
          <ul className="space-y-1">
            {documents.map((name) => (
              <li
                key={name}
                className={`flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors ${
                  open && sources[open].document === name ? "bg-accent-soft text-accent" : ""
                }`}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" aria-hidden />
                <span className="truncate" title={name}>
                  {name.replace("Harbor Lane - ", "")}
                </span>
              </li>
            ))}
          </ul>
        </aside>

        {/* Conversation */}
        <div className="flex min-h-[420px] flex-col p-4 sm:p-6">
          <div className="ml-auto max-w-md rounded-lg bg-surface px-4 py-3 text-sm">
            I&apos;m getting a dog. What will it cost, and what are the rules?
          </div>

          <div className="mt-6 max-w-xl space-y-3 text-base">
            <p>
              A dog costs a <Highlight>$300 refundable pet deposit</Highlight> plus{" "}
              <Highlight>$35 a month</Highlight> in pet rent.{" "}
              <Citation n={1} open={open === 1} onClick={() => toggle(1)} />
            </p>
            <div className="relative">
              <p>
                You can keep up to 2 pets, and each dog can weigh up to 50 lbs when fully grown.
                Register your dog with the office before it moves in, with a photo and proof of
                current rabies vaccination.{" "}
                <Citation n={2} open={open === 2} onClick={() => toggle(2)} />
              </p>
              {open && <SourcePopover n={open} />}
            </div>
          </div>

          {/* Message box (display only) */}
          <div className="mt-auto pt-8 sm:pt-32">
            <div className="flex h-10 items-center rounded-md border border-line-strong px-3 text-sm text-ink-3">
              Ask about rent, pets, repairs…
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Citation({ n, open, onClick }: { n: SourceNumber; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={`Source ${n}: ${sources[n].path}`}
      className={`inline-flex h-4 min-w-4 -translate-y-0.5 items-center justify-center rounded-sm border px-1 align-middle text-xs leading-none tabular-nums text-accent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        open ? "border-accent bg-accent-soft" : "border-line hover:border-accent"
      }`}
    >
      {n}
    </button>
  );
}

function SourcePopover({ n }: { n: SourceNumber }) {
  const source = sources[n];
  return (
    <div
      role="note"
      className="mt-3 rounded-lg border border-line bg-white p-4 shadow-popover sm:absolute sm:left-0 sm:top-full sm:z-10 sm:mt-2 sm:w-full sm:max-w-sm"
    >
      <p className="flex items-center gap-2 text-xs text-ink-3">
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm border border-accent bg-accent-soft px-1 tabular-nums text-accent">
          {n}
        </span>
        {source.path}
      </p>
      <p className="mt-2 border-l-2 border-accent pl-3 text-sm text-ink-2">
        {source.before}
        <mark className="rounded-sm bg-highlight px-0.5 text-ink">{source.match}</mark>
        {source.after}
      </p>
    </div>
  );
}

/** A highlighter mark on the key facts of an answer. */
function Highlight({ children }: { children: React.ReactNode }) {
  return <mark className="rounded-sm bg-highlight px-0.5 font-semibold text-ink">{children}</mark>;
}
