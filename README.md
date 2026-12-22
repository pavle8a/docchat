# DocChat

Businesses upload their PDFs; customers and staff ask questions in plain English. Every answer
comes **only** from those documents, with numbered citations that open the exact source text.

**Live demo:** https://docchat-seven.vercel.app, then click **Try the demo** (no sign-up). The demo
company is **Harbor Lane Property Management**, with a tenant handbook, a fee schedule and a
maintenance FAQ (the PDFs in [`demo-docs/`](demo-docs)).

![The chat: an answer with numbered citations, and the source text of citation 1 with the supporting words highlighted](docs/screenshots/chat.png)

<p>
  <img src="docs/screenshots/mobile-chat.png" width="300" alt="The chat on a phone: the source opens as a bottom sheet">
</p>

## What it does

- **Answers only from your documents.** No outside knowledge. If the documents don't cover a
  question ("What's the WiFi password?"), it says so and suggests asking the office.
- **A citation for every claim.** Numbered chips sit right after the sentences they support. Click
  one to see the section ("Fees & Pricing › 4. Pet Fees") with the exact supporting words
  highlighted. On a phone it opens as a bottom sheet.
- **Emergencies first.** "I smell gas" starts with the emergency steps from the documents.
- **Follow-up questions.** "How much is a dog?" then "and for cats?" works.
- **Questions across documents.** The 8 most relevant sections of all documents are searched together.
- **Plans and billing.** Free (3 documents, 20 questions a day) and Pro ($19/month, 50 documents,
  500 questions a day) with Stripe Checkout in test mode.
- **Private by design.** Every table uses Postgres Row Level Security: each account can only
  read its own documents, enforced by the database, not just the app.

![The landing page](docs/screenshots/landing.png)
![The documents page with three processed PDFs](docs/screenshots/documents.png)

## How it works

```
Upload a PDF
  → store the file (Supabase Storage)
  → extract the text (unpdf)
  → split it by section heading, keeping tables with their heading (src/lib/documents/chunk.ts)
  → embed each section with gte-small, in a Supabase Edge Function (no external embedding API)
  → save sections + embeddings in Postgres (pgvector)

Ask a question
  → embed the question the same way
  → find the 8 closest sections (match_chunks, a SQL function)
  → send them to Claude (claude-haiku-5-5) as documents with citations turned on
  → stream the answer back; the citations give the exact character ranges to highlight
```

## Tech stack

- **Next.js 16** (App Router, TypeScript, Cache Components) + **Tailwind CSS v4**
- **Supabase**: Auth (email + password), Postgres + **pgvector**, Storage, Edge Functions
  (built-in **gte-small** embedding model)
- **Claude API** (`claude-haiku-5-5`): streamed answers with the citations feature
- **Stripe** Checkout, customer portal and webhooks (test mode)
- **Vercel** hosting, plus a weekly cron that keeps the free Supabase project from pausing

## Project map

| Path | What it is |
|------|------------|
| `src/app/page.tsx` | Landing page |
| `src/app/(auth)/` | Sign up, log in, "Try the demo" |
| `src/app/dashboard/` | The app: Documents, Chat, Plan |
| `src/app/api/chat/route.ts` | Answers a question (search, Claude, stream) |
| `src/app/api/stripe/webhook/route.ts` | Switches a user's plan after Stripe payments |
| `src/app/api/keep-alive/route.ts` | Weekly ping (see `vercel.json`) |
| `src/lib/documents/` | PDF reading, chunking, embedding |
| `src/lib/chat/` | Search, the system prompt, daily limits |
| `src/lib/plans.ts` | The Free and Pro plans |
| `supabase/migrations/` | All SQL: tables, Row Level Security, search function |
| `supabase/functions/embed/` | The Edge Function that runs gte-small |
| `scripts/` | `preview-chunks` and `setup-demo` |

## Run it locally

You need Node.js 22 or newer, a free [Supabase](https://supabase.com) project, a Claude API key and a
Stripe account in test mode.

1. Install: `npm install`
2. Copy `.env.example` to `.env.local` and fill in every value (each line says where to find it).
3. In the Supabase SQL Editor, run each file in `supabase/migrations/` in date order.
4. Create the Edge Function `embed` in the Supabase dashboard with the code from
   `supabase/functions/embed/index.ts` (keep "Verify JWT" on).
5. Create the demo account: `npm run setup-demo`
6. Start: `npm run dev` and open http://localhost:3000
7. For payments locally, forward Stripe's webhooks in a second terminal:
   `stripe listen --forward-to localhost:3000/api/stripe/webhook`
   (use the `whsec_...` it prints as `STRIPE_WEBHOOK_SECRET`). Pay with card `4242 4242 4242 4242`.

Useful: `npm run preview-chunks -- "demo-docs/Harbor Lane - Fees and Pricing.pdf"` prints how a PDF
is split into sections, without uploading anything.

## The demo account

`npm run setup-demo` creates an already-confirmed user (`DEMO_EMAIL` / `DEMO_PASSWORD` in
`.env.local`), uploads the PDFs from `demo-docs/`, and marks the account read-only
(`app_metadata.demo`). The **Try the demo** button logs visitors into it on the server, so the
password is never shown. The app hides uploads, deletes and billing for it, and the database
refuses them too (`supabase/migrations/20261220000000_demo_account.sql`). It shares one daily
limit of 100 questions. Run the script again at any time to reset the demo documents.
