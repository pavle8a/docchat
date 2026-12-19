"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { MAX_QUESTION_LENGTH, type ChatEvent, type HistoryMessage, type Source } from "@/lib/chat/types";
import { Answer, type Block, type Turn } from "./answer";

export type ChatDocument = { id: string; name: string };

/** Which citation's source is open: the answer it belongs to and its number. */
type OpenCitation = { turnId: number; n: number; documentId: string } | null;

/**
 * The chat: a list of questions and answers, and a message box.
 * Sending a question calls POST /api/chat and reads the answer as it streams
 * in (one JSON event per line, see src/lib/chat/types.ts).
 * The conversation lives in this page only; it starts fresh on reload.
 */
export function Chat({ documents }: { documents: ChatDocument[] }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [open, setOpen] = useState<OpenCitation>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastId = useRef(0);

  const last = turns.at(-1);
  const busy = last?.status === "searching" || last?.status === "answering";

  // Stop a running answer when the user leaves the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Escape closes the open source.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Follow the answer as it streams in, unless the user scrolled up to read.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && busy && el.scrollHeight - el.scrollTop - el.clientHeight < 160) {
      el.scrollTop = el.scrollHeight;
    }
  }, [turns, busy]);

  async function ask(text: string, previous: Turn[]) {
    const id = ++lastId.current; // a unique id for this question
    const update = (patch: Partial<Turn>) =>
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)));

    setTurns([...previous, { id, question: text, sources: [], blocks: [], status: "searching" }]);
    setOpen(null);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }));

    // Earlier answered questions, so follow-ups like "and for cats?" make sense.
    const history: HistoryMessage[] = previous
      .filter((t) => t.status === "done")
      .flatMap((t) => [
        { role: "user" as const, text: t.question },
        { role: "assistant" as const, text: t.blocks.map((b) => b.text).join("") },
      ]);

    const controller = new AbortController();
    abortRef.current = controller;

    let sources: Source[] = [];
    const blocks: Block[] = [];
    let ending: Partial<Turn> | null = null;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, history }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        update({ status: "error", error: data?.error ?? "The question could not be sent. Try again." });
        return;
      }

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? ""; // a line that hasn't fully arrived yet

        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as ChatEvent;
          if (event.type === "sources") sources = event.sources;
          else if (event.type === "block") blocks.push({ text: "", cites: [] });
          else if (event.type === "text") {
            if (blocks.length === 0) blocks.push({ text: "", cites: [] });
            blocks[blocks.length - 1].text += event.text;
          } else if (event.type === "cite") {
            blocks.at(-1)?.cites.push({ source: event.source, start: event.start, end: event.end });
          } else if (event.type === "error") ending = { status: "error", error: event.message };
          else if (event.type === "done") ending = { status: "done" };
        }

        update({
          sources,
          blocks: blocks.map((b) => ({ text: b.text, cites: [...b.cites] })),
          status: blocks.length > 0 ? "answering" : "searching",
        });
      }
      update(ending ?? { status: "error", error: "The answer was cut off. Try again." });
    } catch {
      if (controller.signal.aborted) return; // "New chat" or leaving the page
      update({ status: "error", error: "The connection was lost. Check your connection and try again." });
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setQuestion("");
    ask(text, turns);
  }

  function newChat() {
    abortRef.current?.abort();
    setTurns([]);
    setOpen(null);
  }

  return (
    <div className="flex min-h-0 flex-1 gap-6">
      {/* The documents being searched (large screens). The cited one is selected. */}
      <aside className="hidden w-60 shrink-0 border-r border-line pr-4 lg:block">
        <p className="px-2 text-xs font-medium text-ink-3">
          Searching {documents.length} {documents.length === 1 ? "document" : "documents"}
        </p>
        <ul className="mt-2 space-y-1">
          {documents.map((doc) => {
            const selected = open?.documentId === doc.id;
            return (
              <li
                key={doc.id}
                className={`flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors ${
                  selected ? "bg-accent-soft text-accent" : "text-ink-2"
                }`}
              >
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
                <span className="truncate" title={doc.name}>
                  {doc.name}
                </span>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Chat</h1>
          {turns.length > 0 && (
            <button type="button" onClick={newChat} className={`${buttonClass("ghost", "sm")} max-sm:h-10`}>
              New chat
            </button>
          )}
        </div>

        <div ref={scrollRef} className="mt-6 min-h-0 flex-1 overflow-y-auto">
          {turns.length === 0 ? (
            <div>
              <p className="text-sm font-medium">No messages yet</p>
              <p className="mt-1 max-w-prose text-sm text-ink-2">
                Ask anything about your documents. Every answer shows numbered sources; click a number to see
                the exact text it came from.
              </p>
            </div>
          ) : (
            <div className="space-y-8 pb-6">
              {turns.map((turn, i) => (
                <div key={turn.id} className="space-y-4">
                  <p className="ml-auto max-w-md whitespace-pre-wrap break-words rounded-lg bg-surface px-4 py-3 text-sm">
                    {turn.question}
                  </p>
                  <Answer
                    turn={turn}
                    openNumber={open?.turnId === turn.id ? open.n : null}
                    onToggle={(n, documentId) =>
                      setOpen((o) => (o?.turnId === turn.id && o.n === n ? null : { turnId: turn.id, n, documentId }))
                    }
                    onClose={() => setOpen(null)}
                    onRetry={i === turns.length - 1 ? () => ask(turn.question, turns.slice(0, -1)) : undefined}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="border-t border-line pt-4">
          <div className="flex gap-2">
            <label htmlFor="question" className="sr-only">
              Your question
            </label>
            <input
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={MAX_QUESTION_LENGTH}
              placeholder="Ask a question about your documents…"
              autoComplete="off"
              className="block h-9 min-w-0 flex-1 rounded-md border border-line-strong bg-white px-3 text-sm placeholder:text-ink-3 focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent/30 max-sm:h-10"
            />
            <button
              type="submit"
              disabled={busy || question.trim() === ""}
              className={`${buttonClass("primary")} max-sm:h-10`}
            >
              {busy ? (
                <>
                  <Spinner />
                  Answering…
                </>
              ) : (
                "Send"
              )}
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-3">Answers come only from your documents.</p>
        </form>
      </section>
    </div>
  );
}
