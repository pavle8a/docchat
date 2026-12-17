/**
 * Shows how DocChat splits a PDF into chunks, without uploading anything.
 * Usage: npm run preview-chunks -- "demo-docs/Harbor Lane - Fees and Pricing.pdf"
 */
import { readFile } from "node:fs/promises";
import { extractPdf, wordCount } from "../src/lib/documents/extract";
import { chunkDocument } from "../src/lib/documents/chunk";

for (const file of process.argv.slice(2)) {
  const pdf = await extractPdf(new Uint8Array(await readFile(file)));
  const title = pdf.title ?? file.replace(/^.*[\\/]/, "").replace(/\.pdf$/i, "");
  const chunks = chunkDocument(title, pdf.blocks);
  console.log(`\n=== ${file}\nTitle: ${title} | ${pdf.pageCount} pages | ${chunks.length} chunks`);
  chunks.forEach((chunk, i) => {
    console.log(`\n--- Chunk ${i + 1} (${wordCount(chunk.content)} words)\n${chunk.content}`);
  });
}
