"use client";

import { Fragment, useEffect, useRef } from "react";
import { buttonClass } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { Source } from "@/lib/chat/types";

/** A piece of the answer and the source passages that back it up. */
export type Block = { text: string; cites: { source: number; start: number; end: number }[] };

export type Turn = {
  id: number;
  question: string;
  sources: Source[]; // the chunks Claude read; `cites` point into this list
  blocks: Block[];
  status: "searching" | "answering" | "done" | "error";
  error?: string;
};

type AnswerProps = {
  turn: Turn;
  openNumber: number | null; // which citation's popover is open, if any
  onToggle: (n: number, documentId: string) => void;
  onClose: () => void;
  onRetry?: () => void; // only on the last answer
};

/**
 * One answer: the streamed text with numbered citation chips, the key facts
 * highlighted, and a popover with the exact source text for the open citation.
 */
export function Answer({ turn, openNumber, onToggle, onClose, onRetry }: AnswerProps) {
  const { order, ranges } = numberSources(turn.blocks);
  const segments = toSegments(turn.blocks, order);
  const hasText = turn.blocks.some((b) => b.text.trim() !== "");
  const openSource = openNumber ? turn.sources[order[openNumber - 1]] : undefined;

  return (
    <div className="relative max-w-prose">
      {!hasText && (turn.status === "searching" || turn.status === "answering") && (
        <p className="flex items-center gap-2 text-sm text-ink-3">
          <Spinner />
          Searching your documents…
        </p>
      )}

      {hasText && (
        <p className="whitespace-pre-wrap break-words text-base">
          {segments.map((s, i) =>
            s.kind === "cite" ? (
              <CitationChip
                key={i}
                n={s.n}
                label={turn.sources[order[s.n - 1]].section}
                open={openNumber === s.n}
                onClick={() => onToggle(s.n, turn.sources[order[s.n - 1]].documentId)}
              />
            ) : s.marked ? (
              <mark key={i} className="rounded-sm bg-highlight px-0.5 font-semibold text-ink">
                {s.text}
              </mark>
            ) : (
              <Fragment key={i}>{s.text}</Fragment>
            ),
          )}
        </p>
      )}

      {turn.status === "error" && (
        <div role="alert" className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          <p>{turn.error}</p>
          {onRetry && (
            <button type="button" onClick={onRetry} className={`${buttonClass("secondary", "sm")} mt-2 max-sm:h-10`}>
              Try again
            </button>
          )}
        </div>
      )}

      {openNumber && openSource && (
        <SourcePopover
          n={openNumber}
          source={openSource}
          ranges={ranges.get(order[openNumber - 1]) ?? []}
          onClose={onClose}
        />
      )}
    </div>
  );
}

function CitationChip({ n, label, open, onClick }: { n: number; label: string; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={`Source ${n}: ${label}`}
      className={`mx-0.5 inline-flex h-4 min-w-4 -translate-y-0.5 items-center justify-center rounded-sm border px-1 align-middle text-xs leading-none tabular-nums text-accent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        open ? "border-accent bg-accent-soft" : "border-line hover:border-accent"
      }`}
    >
      {n}
    </button>
  );
}

/**
 * The source of a citation: section path and the chunk's text, with the
 * sentences Claude cited marked. A popover on desktop, a bottom sheet on phones.
 */
function SourcePopover({
  n,
  source,
  ranges,
  onClose,
}: {
  n: number;
  source: Source;
  ranges: { start: number; end: number }[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [n]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`Source ${n}`}
      className="fixed inset-x-0 bottom-0 z-20 max-h-[70dvh] overflow-y-auto rounded-t-lg border-t border-line bg-white p-4 shadow-popover sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:max-h-96 sm:w-full sm:max-w-md sm:rounded-lg sm:border"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs text-ink-2">
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm border border-accent bg-accent-soft px-1 tabular-nums text-accent">
              {n}
            </span>
            {source.section.replaceAll(" > ", " › ")}
          </p>
          <p className="mt-1 truncate text-xs text-ink-3" title={source.fileName}>
            {source.fileName}
          </p>
        </div>
        <button type="button" onClick={onClose} className={`${buttonClass("ghost", "sm")} max-sm:h-10`}>
          Close
        </button>
      </div>
      <p className="mt-3 whitespace-pre-wrap border-l-2 border-accent pl-3 text-sm text-ink-2">
        {splitByRanges(source.text, ranges).map((part, i) =>
          part.marked ? (
            <mark key={i} className="rounded-sm bg-highlight px-0.5 text-ink">
              {part.text}
            </mark>
          ) : (
            <Fragment key={i}>{part.text}</Fragment>
          ),
        )}
      </p>
    </div>
  );
}

/* ---------- helpers (plain functions, no React) ---------- */

/**
 * Citation numbers follow the order of first use: the first source cited is
 * [1], the next new one [2], and a source cited again keeps its number.
 * `order[n - 1]` is the index (in turn.sources) of citation n.
 * `ranges` holds, per source, every passage that was cited from it.
 */
function numberSources(blocks: Block[]) {
  const order: number[] = [];
  const ranges = new Map<number, { start: number; end: number }[]>();
  for (const block of blocks) {
    for (const { source, start, end } of block.cites) {
      if (!ranges.has(source)) {
        order.push(source);
        ranges.set(source, []);
      }
      ranges.get(source)!.push({ start, end });
    }
  }
  return { order, ranges };
}

type Segment = { kind: "text"; text: string; marked: boolean } | { kind: "cite"; n: number };

/**
 * Turns the answer into text pieces and citation chips. Each block's chips go
 * right after its text. Text between **double asterisks** is a key fact and
 * gets the highlighter (a key fact may span several blocks).
 */
function toSegments(blocks: Block[], order: number[]) {
  const segments: Segment[] = [];
  let marked = false;
  let lineStart = true; // is the next block's text at the start of a line?
  for (const block of blocks) {
    // The answer's list lines start with "- "; show them as bullets.
    let blockText = block.text.replace(/\n- /g, "\n• ");
    if (lineStart && blockText.startsWith("- ")) blockText = "• " + blockText.slice(2);
    if (blockText) lineStart = blockText.endsWith("\n");

    blockText.split("**").forEach((text, i) => {
      if (i > 0) marked = !marked;
      if (text) segments.push({ kind: "text", text, marked });
    });
    const numbers = new Set(block.cites.map((c) => order.indexOf(c.source) + 1));
    for (const n of numbers) segments.push({ kind: "cite", n });
  }
  return segments;
}

/** Splits a source's text into plain and highlighted parts. */
function splitByRanges(text: string, ranges: { start: number; end: number }[]) {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const parts: { text: string; marked: boolean }[] = [];
  let at = 0;
  for (const { start, end } of sorted) {
    const from = Math.max(start, at);
    const to = Math.min(end, text.length);
    if (to <= from) continue; // already covered by an earlier range
    if (from > at) parts.push({ text: text.slice(at, from), marked: false });
    parts.push({ text: text.slice(from, to), marked: true });
    at = to;
  }
  if (at < text.length) parts.push({ text: text.slice(at), marked: false });
  return parts;
}
