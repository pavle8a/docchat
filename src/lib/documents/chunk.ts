import { wordCount, type Block } from "./extract";

/**
 * Step 2 of processing a PDF: split it into chunks, the pieces the chat
 * searches through. The rules (see CLAUDE.md, Phase 3):
 * - one chunk per section heading, not per N characters, so a chunk is about one topic;
 * - a table always stays together with its heading;
 * - every chunk starts with the document title and section path,
 *   e.g. "Fees & Pricing > 4. Pet Fees", so it makes sense on its own;
 * - a chunk has at most ~300 words (the embedding model reads ~512 tokens).
 */

export type Chunk = {
  section: string; // "Fees & Pricing > 4. Pet Fees"
  content: string; // the section path, a blank line, then the text
};

export const MAX_WORDS = 300;

export function chunkDocument(title: string, blocks: Block[]): Chunk[] {
  const chunks: Chunk[] = [];
  const headings: string[] = []; // the current heading at each level
  let pieces: string[] = []; // the text of the current section so far

  const finishSection = () => {
    if (pieces.length > 0) {
      const path = headings.filter(Boolean);
      const section = [title, ...(path.length > 0 ? path : ["Introduction"])].join(" > ");
      for (const part of packIntoParts(pieces)) {
        chunks.push({ section, content: `${section}\n\n${part}` });
      }
    }
    pieces = [];
  };

  for (const block of blocks) {
    if (block.type === "heading") {
      finishSection();
      headings[block.level - 1] = block.text;
      headings.length = block.level; // a new section ends its old sub-sections
    } else if (block.type === "table") {
      pieces.push(...splitTable(block.rows));
    } else {
      pieces.push(...splitText(block.text));
    }
  }
  finishSection();
  return chunks;
}

/** Puts pieces together in order, starting a new part before going over MAX_WORDS. */
function packIntoParts(pieces: string[]) {
  const parts: string[] = [];
  let current: string[] = [];
  let words = 0;
  for (const piece of pieces) {
    const n = wordCount(piece);
    if (current.length > 0 && words + n > MAX_WORDS) {
      parts.push(current.join("\n"));
      current = [];
      words = 0;
    }
    current.push(piece);
    words += n;
  }
  if (current.length > 0) parts.push(current.join("\n"));
  return parts;
}

/**
 * A table as text, one row per line: "Dog | $300 per dog | $35 per dog".
 * Normally one piece, so it is never cut in half. Only a table too long for
 * one chunk is split by rows, repeating the header row in each part.
 */
function splitTable(rows: string[][]) {
  const lines = rows.map((row) => row.join(" | "));
  if (wordCount(lines.join(" ")) <= MAX_WORDS) return [lines.join("\n")];

  const [header, ...body] = lines;
  const parts: string[] = [];
  let current = [header];
  for (const line of body) {
    if (current.length > 1 && wordCount([...current, line].join(" ")) > MAX_WORDS) {
      parts.push(current.join("\n"));
      current = [header];
    }
    current.push(line);
  }
  parts.push(current.join("\n"));
  return parts;
}

/** A paragraph as one piece, or split at sentence ends if it is too long for one chunk. */
function splitText(text: string) {
  if (wordCount(text) <= MAX_WORDS) return [text];
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [text];
  return packIntoParts(sentences.map((s) => s.trim())).map((part) => part.replace(/\n/g, " "));
}
