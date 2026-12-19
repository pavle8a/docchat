/**
 * What the chat API (src/app/api/chat/route.ts) sends to the browser.
 * The answer streams as one JSON object per line ("NDJSON"):
 *
 *   {"type":"sources","sources":[...]}           the 8 chunks Claude reads
 *   {"type":"block"}                              a new piece of the answer starts
 *   {"type":"text","text":"A dog costs "}         more words of the current piece
 *   {"type":"cite","source":2,"start":0,"end":48} the current piece is backed by
 *                                                 sources[2], characters 0-48
 *   {"type":"error","message":"..."}              something failed; show it
 *   {"type":"done"}                               the answer is complete
 *
 * Shared by the server and the browser, so no secrets in here.
 */

/** One chunk of a document that Claude may cite. */
export type Source = {
  documentId: string;
  fileName: string; // "Harbor Lane - Fees and Pricing.pdf"
  section: string; // "Fees & Pricing > 4. Pet Fees"
  text: string; // the chunk's text, without the section line
};

export type ChatEvent =
  | { type: "sources"; sources: Source[] }
  | { type: "block" }
  | { type: "text"; text: string }
  | { type: "cite"; source: number; start: number; end: number }
  | { type: "error"; message: string }
  | { type: "done" };

/** An earlier question or answer, sent along so follow-up questions work. */
export type HistoryMessage = { role: "user" | "assistant"; text: string };

export const MAX_QUESTION_LENGTH = 1000;
