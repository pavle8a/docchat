import "server-only";
import { getDocumentProxy } from "unpdf";

/**
 * Step 1 of processing a PDF: read its text and work out its structure.
 *
 * A PDF only stores pieces of text with a position and a font size, so we
 * rebuild the structure from the layout:
 * - text on the same height is one line;
 * - a line in a larger font than the body text is a heading
 *   (the largest, used once on page 1, is the document title);
 * - a line with wide gaps between its pieces is a table row;
 * - headers and footers repeated at the top/bottom of every page are dropped.
 */

export type Block =
  | { type: "heading"; level: number; text: string } // level 1 = section, 2 = sub-section, ...
  | { type: "text"; text: string } // a paragraph or a bullet point
  | { type: "table"; rows: string[][]; columnXs: number[] };

export type ExtractedPdf = {
  title: string | null;
  pageCount: number;
  blocks: Block[];
};

type Line = {
  page: number;
  y: number; // distance from the bottom of the page
  size: number; // font size
  cells: { x: number; text: string }[]; // more than one cell = table row
  inMargin: boolean; // in the top or bottom 10% of the page
};

const CELL_GAP = 12; // a horizontal gap wider than this (in points) separates table cells

export async function extractPdf(data: Uint8Array): Promise<ExtractedPdf> {
  const pdf = await getDocumentProxy(data);
  let lines: Line[] = [];
  for (let page = 1; page <= pdf.numPages; page++) {
    lines.push(...(await readLines(pdf, page)));
  }

  lines = dropRepeatedHeadersAndFooters(lines, pdf.numPages);
  const bodySize = mostCommonSize(lines);

  // Heading sizes, largest first. The largest one is the title if it appears
  // exactly once, on page 1.
  const isHeadingLine = (l: Line) =>
    l.cells.length === 1 && l.size >= bodySize + 0.4 && wordCount(l.cells[0].text) <= 20;
  let headingSizes = [...new Set(lines.filter(isHeadingLine).map((l) => l.size))].sort((a, b) => b - a);

  let title: string | null = null;
  const largest = lines.filter((l) => isHeadingLine(l) && l.size === headingSizes[0]);
  if (largest.length === 1 && largest[0].page === 1 && headingSizes.length > 1) {
    title = largest[0].cells[0].text;
    lines = lines.filter((l) => l !== largest[0]);
    headingSizes = headingSizes.slice(1);
  }

  return { title, pageCount: pdf.numPages, blocks: toBlocks(lines, isHeadingLine, headingSizes) };
}

/** Groups a page's text pieces into lines, and each line into cells. */
async function readLines(pdf: Awaited<ReturnType<typeof getDocumentProxy>>, pageNumber: number) {
  const page = await pdf.getPage(pageNumber);
  const pageHeight = page.getViewport({ scale: 1 }).height;
  const content = await page.getTextContent();

  const pieces = content.items
    .filter((item) => "str" in item && item.str.trim() !== "")
    .map((item) => {
      const piece = item as { str: string; transform: number[]; width: number; height: number };
      return {
        text: piece.str,
        x: piece.transform[4],
        y: piece.transform[5],
        width: piece.width,
        size: Math.round(piece.height * 2) / 2,
      };
    })
    // Top to bottom, then left to right.
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: Line[] = [];
  let current: typeof pieces = [];
  const flush = () => {
    if (current.length === 0) return;
    current.sort((a, b) => a.x - b.x);
    const cells: Line["cells"] = [];
    let end = -Infinity; // where the previous piece ended
    for (const p of current) {
      const gap = p.x - end;
      if (gap > CELL_GAP || cells.length === 0) {
        cells.push({ x: p.x, text: p.text.trim() });
      } else {
        const cell = cells[cells.length - 1];
        cell.text += (gap > 1.5 ? " " : "") + p.text.trim();
      }
      end = p.x + p.width;
    }
    const y = current[0].y;
    lines.push({
      page: pageNumber,
      y,
      size: Math.max(...current.map((p) => p.size)),
      cells,
      inMargin: y > pageHeight * 0.9 || y < pageHeight * 0.1,
    });
    current = [];
  };

  for (const piece of pieces) {
    if (current.length > 0 && Math.abs(current[0].y - piece.y) > 2) flush();
    current.push(piece);
  }
  flush();
  return lines;
}

/** Removes lines like "Page 2" or the company address that repeat on every page. */
function dropRepeatedHeadersAndFooters(lines: Line[], pageCount: number) {
  if (pageCount < 2) return lines;
  // "Page 1" and "Page 2" count as the same line.
  const key = (l: Line) => l.cells.map((c) => c.text).join(" ").replace(/\d+/g, "#");
  const pagesPerKey = new Map<string, Set<number>>();
  for (const l of lines.filter((l) => l.inMargin)) {
    const pages = pagesPerKey.get(key(l)) ?? new Set();
    pages.add(l.page);
    pagesPerKey.set(key(l), pages);
  }
  return lines.filter((l) => !(l.inMargin && (pagesPerKey.get(key(l))?.size ?? 0) >= 2));
}

/** The font size of the body text: the size used for the most characters. */
function mostCommonSize(lines: Line[]) {
  const chars = new Map<number, number>();
  for (const l of lines.filter((l) => l.cells.length === 1)) {
    chars.set(l.size, (chars.get(l.size) ?? 0) + l.cells[0].text.length);
  }
  return [...chars.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
}

/** Turns lines into headings, paragraphs, bullet points and tables. */
function toBlocks(lines: Line[], isHeadingLine: (l: Line) => boolean, headingSizes: number[]) {
  const blocks: Block[] = [];
  let previous: Line | undefined;

  for (const line of lines) {
    const last = blocks[blocks.length - 1];
    // The previous line is right above this one (same paragraph or table row).
    const isClose =
      previous !== undefined && previous.page === line.page && previous.y - line.y < line.size * 1.6;
    const text = line.cells.map((c) => c.text).join(" ");

    if (isHeadingLine(line)) {
      const level = headingSizes.indexOf(line.size) + 1;
      // A long heading that wrapped onto a second line.
      if (last?.type === "heading" && last.level === level && isClose) last.text += " " + text;
      else blocks.push({ type: "heading", level, text });
    } else if (last?.type === "table" && isClose && line.cells[0].x > last.columnXs[0] + 5) {
      // Text that wrapped inside a table cell: add it to the cell above.
      const row = last.rows[last.rows.length - 1];
      for (const cell of line.cells) {
        const col = closestColumn(last.columnXs, cell.x);
        row[col] = `${row[col]} ${cell.text}`.trim();
      }
    } else if (line.cells.length > 1) {
      // A table row. It belongs to the table above if there is one right before it.
      const sameTable = last?.type === "table" && previous?.page === line.page;
      const table =
        sameTable && last.type === "table"
          ? last
          : { type: "table" as const, rows: [], columnXs: line.cells.map((c) => c.x) };
      const row = table.columnXs.map(() => "");
      for (const cell of line.cells) {
        const col = closestColumn(table.columnXs, cell.x);
        row[col] = `${row[col]} ${cell.text}`.trim();
      }
      table.rows.push(row);
      if (table !== last) blocks.push(table);
    } else if (/^[•▪●◦]/.test(text)) {
      blocks.push({ type: "text", text: "- " + text.replace(/^[•▪●◦]\s*/, "") });
    } else if (last?.type === "text" && isClose && !isHeadingLine(previous!)) {
      last.text += " " + text; // next line of the same paragraph
    } else {
      blocks.push({ type: "text", text });
    }
    previous = line;
  }
  return blocks;
}

function closestColumn(columnXs: number[], x: number) {
  let best = 0;
  columnXs.forEach((colX, i) => {
    if (Math.abs(colX - x) < Math.abs(columnXs[best] - x)) best = i;
  });
  return best;
}

export function wordCount(text: string) {
  return text.split(/\s+/).filter(Boolean).length;
}
