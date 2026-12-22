import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan } from "@/lib/billing";
import { findRelevantChunks } from "@/lib/chat/retrieve";
import { isDemoClaims } from "@/lib/auth";
import { DEMO_DAILY_QUESTION_LIMIT, questionsLeftToday, recordQuestion } from "@/lib/chat/limits";
import { buildMessages, SYSTEM_PROMPT } from "@/lib/chat/prompt";
import { MAX_QUESTION_LENGTH, type ChatEvent, type HistoryMessage } from "@/lib/chat/types";

// The cheapest Haiku: fast and plenty for answering from a few sections.
const MODEL = "claude-haiku-5-5";
const MAX_HISTORY = 6; // the last 3 questions and answers

// An answer normally takes a few seconds; this is the hard stop.
export const maxDuration = 60;

/**
 * POST /api/chat  { question, history }
 * 1. checks the user is logged in and under their daily question limit,
 * 2. finds the 8 most relevant chunks of their documents,
 * 3. asks Claude to answer from them, with citations,
 * 4. streams the answer back line by line (see src/lib/chat/types.ts).
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    return Response.json({ error: "Your session ended. Log in again to ask questions." }, { status: 401 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set. Add it to .env.local (and to Vercel).");
    return Response.json(
      { error: "The AI service is not set up yet. The site owner needs to add the Claude API key." },
      { status: 500 },
    );
  }

  const input = readInput(await request.json().catch(() => null));
  if ("error" in input) return Response.json({ error: input.error }, { status: 400 });
  const { question, history } = input;

  // The daily question limit of the user's plan (the demo account has its own).
  const { plan } = await getUserPlan(supabase);
  const isDemo = isDemoClaims(auth.claims);
  const dailyLimit = isDemo ? DEMO_DAILY_QUESTION_LIMIT : plan.dailyQuestionLimit;
  try {
    if ((await questionsLeftToday(supabase, dailyLimit)) === 0) {
      const upgrade = plan.id === "free" ? " Upgrade to Pro on the Plan page for more." : "";
      const error = isDemo
        ? "The demo has reached today's question limit. Create a free account to keep asking, or try the demo again tomorrow."
        : `You've asked ${dailyLimit} questions today, the daily limit of the ${plan.name} plan. Ask again tomorrow.${upgrade}`;
      return Response.json({ error }, { status: 429 });
    }
  } catch {
    return Response.json({ error: "Your question could not be sent. Try again in a minute." }, { status: 502 });
  }

  // Search with the previous question too, so "and for cats?" still finds the pet fees.
  const previousQuestion = history.findLast((m) => m.role === "user")?.text ?? "";
  let sources;
  try {
    sources = await findRelevantChunks(supabase, `${previousQuestion}\n${question}`.trim());
  } catch {
    return Response.json({ error: "Your documents could not be searched. Try again in a minute." }, { status: 502 });
  }
  if (sources.length === 0) {
    return Response.json(
      { error: "None of your documents is ready yet. Upload a PDF and wait until it shows Ready." },
      { status: 400 },
    );
  }

  await recordQuestion(supabase);

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (event: ChatEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      send({ type: "sources", sources });

      try {
        // Reads ANTHROPIC_API_KEY from the environment.
        const client = new Anthropic();
        const stream = client.messages.stream(
          {
            model: MODEL,
            max_tokens: 4096,
            output_config: { effort: "low" }, // quick answers; the hard part is finding the right sections
            system: SYSTEM_PROMPT,
            messages: buildMessages(history, question, sources),
          },
          { signal: request.signal }, // stop (and stop paying) if the user leaves
        );

        for await (const event of stream) {
          if (event.type === "content_block_start" && event.content_block.type === "text") {
            send({ type: "block" });
          } else if (event.type === "content_block_delta") {
            if (event.delta.type === "text_delta") {
              send({ type: "text", text: event.delta.text });
            } else if (event.delta.type === "citations_delta" && event.delta.citation.type === "char_location") {
              const c = event.delta.citation;
              send({ type: "cite", source: c.document_index, start: c.start_char_index, end: c.end_char_index });
            }
          }
        }

        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          send({ type: "error", message: "This question can't be answered here. Try rephrasing it." });
        } else {
          send({ type: "done" });
        }
      } catch (error) {
        if (!request.signal.aborted) send({ type: "error", message: errorMessage(error) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** Checks the request body: a non-empty question and a short, well-formed history. */
function readInput(raw: unknown): { question: string; history: HistoryMessage[] } | { error: string } {
  const body = (raw ?? {}) as { question?: unknown; history?: unknown };
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) return { error: "Type a question first." };
  if (question.length > MAX_QUESTION_LENGTH) {
    return { error: `Questions can be up to ${MAX_QUESTION_LENGTH} characters. Shorten it and try again.` };
  }

  const history = (Array.isArray(body.history) ? body.history : [])
    .filter(
      (m): m is HistoryMessage =>
        (m?.role === "user" || m?.role === "assistant") && typeof m.text === "string" && m.text.trim() !== "",
    )
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 4000) }));
  // The conversation sent to Claude must start with a question.
  while (history[0]?.role === "assistant") history.shift();

  return { question, history };
}

/** Turns an API error into a message for the user; the details go to the server log. */
function errorMessage(error: unknown) {
  console.error("Chat failed:", error);
  if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError) {
    return "The AI service is busy right now. Try again in a minute.";
  }
  if (error instanceof Anthropic.AuthenticationError) {
    return "The AI service is not set up correctly. The site owner needs to check the Claude API key.";
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return "The AI service could not be reached. Try again in a minute.";
  }
  return "Something went wrong while writing the answer. Try again.";
}
