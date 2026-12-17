# DocChat

Upload PDF documents and ask questions about them in a chat. Answers come only from the
uploaded documents, with the source of each answer shown underneath.

Demo company: **Harbor Lane Property Management** (sample PDFs in `demo-docs/`).

## Tech stack

- Next.js (App Router, TypeScript) + Tailwind CSS
- Supabase: Auth, Postgres + pgvector, Storage, Edge Functions (gte-small embeddings)
- Claude API (Haiku) for streaming answers
- Stripe Checkout (test mode)
- Deployed on Vercel

## Run locally

Copy `.env.example` to `.env.local` and fill in your Supabase URL and publishable key.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

_A full README with screenshots comes in the final phase._
