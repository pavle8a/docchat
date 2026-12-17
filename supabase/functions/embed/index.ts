// Supabase Edge Function "embed": turns text into embeddings (lists of 384
// numbers) with the gte-small model built into Supabase. No outside API, no key.
//
// Request:  POST { "texts": ["chunk one", "chunk two"] }  (1 to 10 texts)
// Response: { "embeddings": [[0.01, -0.02, ...], [...]] }
//
// "Verify JWT" stays ON for this function, so only logged-in users of the app
// can call it. The app calls it from the server (src/lib/documents/embed.ts).
// This is Deno code, deployed to Supabase; it is not part of the Next.js build.

const session = new Supabase.ai.Session("gte-small");

const MAX_TEXTS = 10; // keeps each call well within the function's CPU limit

Deno.serve(async (req) => {
  let texts: unknown;
  try {
    ({ texts } = await req.json());
  } catch {
    return Response.json({ error: "Send JSON: { texts: string[] }" }, { status: 400 });
  }

  if (
    !Array.isArray(texts) ||
    texts.length === 0 ||
    texts.length > MAX_TEXTS ||
    !texts.every((t) => typeof t === "string" && t.trim() !== "")
  ) {
    return Response.json(
      { error: `"texts" must be a list of 1 to ${MAX_TEXTS} non-empty strings.` },
      { status: 400 },
    );
  }

  const embeddings: number[][] = [];
  for (const text of texts as string[]) {
    // mean_pool + normalize: one vector per text, ready for cosine similarity.
    const embedding = await session.run(text, { mean_pool: true, normalize: true });
    embeddings.push(embedding as number[]);
  }

  return Response.json({ embeddings });
});
