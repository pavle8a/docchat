@AGENTS.md

# DocChat

Portfolio SaaS demo: businesses upload PDFs, users ask questions, answers come only from the
documents with numbered citations. Demo company: Harbor Lane Property Management (`demo-docs/`).
Work in phases; after each phase stop and explain how to test it. Secrets live only in
`.env.local` (git-ignored). Every Supabase table uses Row Level Security.

## Working with the owner

- Beginner, on Windows (PowerShell, VS Code). Explain every step they must do themselves
  (accounts, dashboard settings, clicks) click by click. Keep code clean and simple: they must be
  able to explain it to clients.
- After each phase: STOP, give a short test checklist, and wait for "next".
- When the owner is busy, build the phase on a git branch and leave them a checklist; merge into
  `main` (which Vercel deploys) only after they've tested it and said "merge".

## Stack (use exactly this)

Next.js 16 (App Router, TypeScript, `src/`, Cache Components on) + Tailwind v4 · Supabase (Auth
email/password, Postgres + pgvector, Storage) · embeddings in a Supabase Edge Function with the
built-in gte-small model (`Supabase.ai.Session('gte-small')`, no external embedding API) · answers
from the Claude API with `claude-haiku-5-5` (cheapest Haiku), streamed · Stripe Checkout in TEST
mode (Free and Pro plans, see `src/lib/plans.ts`) · Vercel. GitHub: pavle8a/docchat. Live:
https://docchat-seven.vercel.app

Next.js 16 notes: middleware is `src/proxy.ts`; reading cookies or the current time needs
`<Suspense>`, and the Supabase session check needs `await io()` first (see `src/lib/auth.ts`).

## Phases

1. Done. Setup, landing page, GitHub, Vercel, then the design-system redesign.
2. Done (merged to `main`). Sign up / log in / log out, protected `/dashboard`. Email confirmation
   is ON; `/auth/callback` handles the link, `/login?notice=link` explains a failed link. Vercel
   has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (type Config, all
   environments). Real secrets (service role, Claude, Stripe) must use type Secret, no `PUBLIC_`.
3. Done (merged to `main`). The SQL in `supabase/migrations/` is run by hand in the SQL Editor.
   The project does NOT auto-grant new tables to the API: every new table needs
   `grant ... to authenticated` (never `anon`) besides its RLS policies. Edge Function `embed`
   (gte-small, Verify JWT on) is deployed via the dashboard editor; its file must be `index.ts`.
   `npm run preview-chunks -- <pdf>` prints how a PDF is chunked.
   PDF upload: store the file in Storage, extract text, chunk, embed, save to the database; list
   documents with status. Chunking: split by section heading, not by character count; keep each
   table together with its heading in one chunk; start every chunk with document title and section
   heading (e.g. "Fees & Pricing > 4. Pet Fees"); keep chunks under ~300 words (gte-small reads
   ~512 tokens).
4. Tested OK by the owner (2026-12-20), not yet merged (branch `phase-4-chat`). Needs: SQL
   `supabase/migrations/20261219000000_match_chunks.sql` run, `ANTHROPIC_API_KEY` in `.env.local`
   and on Vercel (type Secret). Page `/dashboard/chat`, API `src/app/api/chat/route.ts` (NDJSON
   stream, see `src/lib/chat/types.ts`). Citations use the Claude API citations feature: each chunk
   is a plain-text document, so `char_location` gives the exact cited sentences to highlight.
   Chat: retrieve the top 8 chunks (so questions spanning two documents work), send them to
   Claude, stream the answer, show numbered citations (see "Chat citations" below). System prompt:
   answer only from the provided chunks; say clearly when the documents don't cover the question;
   for safety emergencies, give the emergency instructions from the documents first.
5. Tested OK by the owner (2026-12-20), not yet merged (branch `phase-5-stripe`, on top of 4). Needs:
   SQL `supabase/migrations/20261219010000_subscriptions.sql` run; `SUPABASE_SECRET_KEY`,
   `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (all type Secret on Vercel); a Stripe webhook
   endpoint `/api/stripe/webhook` for `checkout.session.completed`,
   `customer.subscription.updated`, `customer.subscription.deleted`; the Stripe customer portal
   activated in test mode. Page `/dashboard/plan`; the price is inline `price_data` from
   `src/lib/plans.ts` (no Stripe Product needed). Uploads respect the plan's document limit.
   Pricing page with Stripe Checkout (test mode); a Stripe webhook switches the user's plan to Pro.
6. Built on branch `phase-6-polish` (on top of 5), waiting for the owner's test. Done: daily
   question limit (SQL `20261219020000_questions.sql`, already run); "Try the demo" on the landing
   and login pages logs into a shared demo account (`DEMO_EMAIL`/`DEMO_PASSWORD`, type Secret on
   Vercel) made by `npm run setup-demo` (confirmed user, demo-docs PDFs, `app_metadata.demo = true`).
   The demo account is read-only: the app hides uploads/deletes/billing and SQL
   `20261220000000_demo_account.sql` makes the database refuse them; it has its own limit of 100
   questions a day. Weekly Vercel cron (`vercel.json`) calls `/api/keep-alive`. README with
   screenshots in `docs/screenshots/`. Embedding sends 5 texts per call (10 hit the Edge
   Function CPU limit, error 546). Known quirk: Haiku often writes a fact in its own words and
   then repeats it as the cited quote; prompt tweaks didn't fix it reliably (left unchanged).

# Design system

Calm, trustworthy, information-dense. Think Linear, Stripe Dashboard, Notion. Every screen in every
phase follows these rules. Tokens live in `src/app/globals.css` (`@theme`); Tailwind's default
colors and text sizes are switched off there, so only the tokens below exist.

## Never

- Gradients, glows, blurred blobs, decorative background shapes.
- Emoji as icons, "sparkles" icons, icon-in-a-colored-square feature grids.
- Wrapping every section in a rounded card with a shadow.
- Centered hero with a gradient headline; color or italics on one word of a headline.
- ALL-CAPS tracked labels above headings, "→" appended to button text.
- Random spacing values (e.g. `p-5`, `mt-7`, `gap-[13px]`).

## Color

One neutral palette and one accent. The accent is rare: links, citations, focus rings,
selected/active states, the one key number on a screen. Primary buttons use ink, not accent.

| Token (Tailwind name) | Hex       | Use                                              |
|-----------------------|-----------|--------------------------------------------------|
| `white`               | `#FFFFFF` | Page background                                  |
| `surface`             | `#F6F7F8` | Subtle panels, table headers, user chat messages |
| `line`                | `#E3E6E9` | Default borders and dividers                     |
| `line-strong`         | `#CBD0D6` | Input borders, secondary button borders          |
| `ink`                 | `#1A1E23` | Headings, body text, primary buttons             |
| `ink-2`               | `#4A525B` | Secondary text                                   |
| `ink-3`               | `#6B737D` | Muted text, placeholders, meta (AA on white)     |
| `accent`              | `#0F6B5E` | Harbor green, used sparingly                     |
| `accent-hover`        | `#0B574C` | Hover for accent elements                        |
| `accent-soft`         | `#E8F3F0` | Active citation / selected row background        |
| `highlight`           | `#FDE9A8` | Highlighter: key facts in answers, matching source text |
| `danger` / `danger-soft`   | `#B42318` / `#FEF3F2` | Errors                              |
| `warning` / `warning-soft` | `#B54708` / `#FFFAEB` | Processing, limits close             |
| `success` / `success-soft` | `#067647` / `#ECFDF3` | Ready / done states                  |

The highlighter is the one warm pop of color. Use it only as `<mark className="rounded-sm
bg-highlight px-0.5 text-ink">` on a few words: the key facts in an AI answer and the exact
matching words in the source text. Never as a background for buttons, panels or sections.

Status colors appear as small text or a 6px dot, never as big filled areas.

## Typography

- **Headings: Schibsted Grotesk** (`font-display`), weights 600/700, tracking `-0.02em` from 24px up.
  A sturdy grotesque made for a news publisher: confident and plain-spoken, less generic than Inter.
- **Body and UI: IBM Plex Sans** (`font-sans`), weights 400/500/600. Built for interfaces, very
  legible at 13-14px, distinct letterforms and tabular numbers for tables and prices.
- Loaded with `next/font/google` in `src/app/layout.tsx`. No other fonts.

Type scale (size / line height). Use only these:

| Class       | Size/LH | Use                                             |
|-------------|---------|-------------------------------------------------|
| `text-xs`   | 12/16   | Captions, table meta, citation numbers          |
| `text-sm`   | 14/20   | Default app UI text, buttons, inputs, tables    |
| `text-base` | 16/26   | Marketing body copy, chat answers               |
| `text-lg`   | 18/28   | Lead paragraphs                                 |
| `text-xl`   | 20/28   | Panel titles, h3                                |
| `text-2xl`  | 24/32   | App page titles                                 |
| `text-3xl`  | 32/40   | Marketing section headings                      |
| `text-4xl`  | 48/52   | Hero headline only (use `text-3xl` on mobile)   |

Line length: body text max about 65 characters (`max-w-prose` or `max-w-xl`). Use `tabular-nums`
for numbers in tables and prices. Sentence case everywhere.

## Spacing and layout

- 4px grid. Use only Tailwind steps 1, 2, 3, 4, 6, 8, 12, 16, 20, 24 (4px to 96px).
- Inside components: 8/12/16px. Between groups: 24/32px. Marketing sections: `py-20` (80px),
  hero `py-16 lg:py-24`. App pages: `p-6` desktop, `p-4` mobile.
- Content width: `max-w-6xl` with `px-4 sm:px-6`. Everything left-aligned, nothing centered except
  icons inside buttons.
- Separate sections with a full-width `border-t border-line`, not with cards or background stripes.
- App shell (later phases): left sidebar 240px with border-r, top bar 56px (`h-14`) with border-b.

## Borders, radius, elevation

- Borders over shadows. Default border: `border-line`, 1px.
- Radius: `rounded-sm` 4px (badges, citation chips), `rounded-md` 6px (buttons, inputs),
  `rounded-lg` 8px (panels, tables, popovers). Nothing larger, except `rounded-full` for dots/avatars.
- The only shadow is `shadow-popover`, for things that float (popovers, menus, dropdowns, sheets).

## Components

Use `buttonClass()` from `src/components/ui/button.ts` for every button and button-styled link.

- **Buttons:** height 36px (`h-9`, `px-4`, `text-sm font-medium`, `rounded-md`); small = `h-8 px-3`.
  - Primary: `bg-ink text-white hover:bg-ink-2`. One per screen area.
  - Secondary: `border border-line-strong bg-white text-ink hover:bg-surface`.
  - Ghost: `text-ink-2 hover:bg-surface hover:text-ink`.
  - Danger: `bg-danger text-white`, only to confirm destructive actions.
  - Disabled: 50% opacity, `cursor-not-allowed`. Loading: keep width, swap label to a verb in
    progress ("Uploading…") with a 14px spinner on the left.
- **Focus:** every interactive element gets `focus-visible:outline-2 outline-offset-2 outline-accent`.
- **Inputs:** `h-9 rounded-md border border-line-strong bg-white px-3 text-sm`, placeholder
  `text-ink-3`, focus border `accent`. Label above in `text-sm font-medium`, help text below in
  `text-xs text-ink-3`, error text below in `text-xs text-danger` plus `border-danger`.
- **Tables:** inside `rounded-lg border border-line`; header row `bg-surface text-xs font-medium
  text-ink-3`; rows `text-sm` with `border-t border-line`, 44px tall (`py-3 px-4`); numbers right
  aligned with `tabular-nums`; row hover `bg-surface`. On mobile, less important columns hide; long
  names truncate with `truncate` and show the full name in a `title` attribute.
- **Status:** 6px dot + text, e.g. green dot "Ready", amber dot "Processing", red dot "Failed".
- **Empty states:** left-aligned inside the area they fill, no illustration: one `text-sm
  font-medium` line saying what is empty, one `text-sm text-ink-2` line saying what to do, one
  primary or secondary button. Example: "No documents yet" / "Upload a PDF to start asking
  questions." / [Upload PDF].
- **Errors:** inline, next to what failed, `bg-danger-soft text-danger` panel with `rounded-md`.
  Say what happened and how to fix it. No apologies, no "Oops".

## States every screen must design (later phases)

Every screen is not done until it has all of these:

1. **Empty** - e.g. no documents yet, no messages yet.
2. **Loading** - skeleton rows in `bg-surface` for lists; for the AI, a "Searching your documents…"
   line, then the answer streams in. Never a blank screen or a full-page spinner.
3. **Error** - inline error with a retry action.
4. **Very long content** - long file names truncate, long answers scroll inside the chat pane,
   long tables scroll horizontally on mobile instead of breaking the layout.
5. **Mobile** (375px wide) - single column, sidebar becomes a menu, tap targets at least 40px.

## Chat citations

Sources look like a real product, not a box under the answer:

- Inside the answer text, small numbered citations: `[1]` style chips, `text-xs tabular-nums`,
  `rounded-sm border border-line px-1`, accent text. Placed right after the sentence they support.
- Clicking a citation opens a popover (`shadow-popover rounded-lg border`) with the section path
  ("Fees & Pricing › 4. Pet Fees") and the exact source text, with the words that support the
  answer marked in `highlight`. The active chip gets `bg-accent-soft border-accent`, and the cited
  document is selected in the document list. On mobile the popover becomes a bottom sheet.
- The same document can be cited more than once; numbers follow the order of first use.
