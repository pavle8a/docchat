import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PLANS } from "@/lib/plans";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <HowItWorks />
        <PricingPreview />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}

/* ---------- Hero ---------- */

function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* soft background glow */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 h-[500px] bg-gradient-to-b from-brand-100 to-transparent opacity-70" />

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-700">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            AI answers grounded in your documents
          </span>

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Your documents, answering your customers&apos; questions.
          </h1>

          <p className="mt-5 max-w-xl text-lg text-slate-600">
            Upload your handbooks, price lists and FAQs. DocChat answers questions in plain English,
            only from what you uploaded, and shows the source of every answer. If the answer
            isn&apos;t in your documents, it says so.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="rounded-lg bg-brand-600 px-5 py-3 text-center font-medium text-white shadow-sm hover:bg-brand-700"
            >
              Start for free
            </Link>
            <Link
              href="/#how-it-works"
              className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-center font-medium text-slate-700 hover:bg-slate-50"
            >
              See how it works
            </Link>
          </div>

          <p className="mt-4 text-sm text-slate-500">No credit card required.</p>
        </div>

        <ChatPreview />
      </div>
    </section>
  );
}

/** A static picture of the chat, so visitors see the product right away. */
function ChatPreview() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-brand-100/60 sm:p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">Harbor Lane Property Management</p>
          <p className="text-xs text-slate-500">3 documents</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
          Online
        </span>
      </div>

      <div className="space-y-4 pt-4 text-sm">
        <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand-600 px-4 py-2.5 text-white">
          I&apos;m getting a dog. What will it cost and what are the rules?
        </div>

        <div className="max-w-[92%] rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3 text-slate-800">
          <p>
            A dog costs a <strong>$300 refundable pet deposit</strong> plus{" "}
            <strong>$35 per month</strong> in pet rent.
          </p>
          <p className="mt-2">
            You can have up to 2 pets, and each dog can weigh up to 50 lbs. Register your dog with
            the office before it moves in, with a photo and proof of rabies vaccination.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <SourceChip label="Fees & Pricing > 4. Pet Fees" />
            <SourceChip label="Tenant Handbook > 4. Pets" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SourceChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600">
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 text-brand-500">
        <path d="M4 3a2 2 0 0 1 2-2h5l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V3Z" />
      </svg>
      {label}
    </span>
  );
}

/* ---------- Features ---------- */

const features = [
  {
    title: "Answers only from your documents",
    text: "DocChat doesn't guess. Every answer is built from the PDFs you uploaded, nothing else.",
  },
  {
    title: "Sources for every answer",
    text: "Each answer shows which document and section it came from, so anyone can check it.",
  },
  {
    title: "Honest when it doesn't know",
    text: "If your documents don't cover a question, DocChat says so clearly instead of making something up.",
  },
  {
    title: "Safety first",
    text: "For emergencies, DocChat leads with the emergency instructions from your documents.",
  },
  {
    title: "Private by design",
    text: "Each account only sees its own documents. Data is protected at the database level.",
  },
  {
    title: "Fast, streaming answers",
    text: "Answers appear word by word in seconds, like a conversation with a colleague.",
  },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-16 border-t border-slate-100 bg-slate-50 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Features"
          title="Everything you need to turn documents into answers"
          text="Built for businesses that get the same questions every day."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                  <path
                    fillRule="evenodd"
                    d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{feature.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- How it works ---------- */

const steps = [
  {
    title: "Upload your PDFs",
    text: "Add handbooks, price lists, policies or FAQs. DocChat reads them and splits them into sections.",
  },
  {
    title: "Ask a question",
    text: "Type a question in plain English, like you would ask a colleague.",
  },
  {
    title: "Get a sourced answer",
    text: "DocChat finds the relevant sections and writes an answer, with the sources listed underneath.",
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="Up and running in three steps"
          text="No training, no setup calls. If you have PDFs, you're ready."
        />

        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-xl border border-slate-200 p-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                {index + 1}
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Pricing preview ---------- */

function PricingPreview() {
  return (
    <section id="pricing" className="scroll-mt-16 border-t border-slate-100 bg-slate-50 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple pricing"
          text="Start free. Upgrade when your team needs more."
        />

        <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
          {PLANS.map((plan) => {
            const highlighted = plan.id === "pro";
            return (
              <div
                key={plan.id}
                className={`rounded-2xl border bg-white p-8 ${
                  highlighted ? "border-brand-500 shadow-lg shadow-brand-100" : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                  {highlighted && (
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                      Most popular
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{plan.description}</p>
                <p className="mt-6">
                  <span className="text-4xl font-bold text-slate-900">${plan.price}</span>
                  <span className="text-slate-500"> / month</span>
                </p>

                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <span className="text-brand-600">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/signup"
                  className={`mt-8 block rounded-lg px-4 py-2.5 text-center font-medium ${
                    highlighted
                      ? "bg-brand-600 text-white hover:bg-brand-700"
                      : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {highlighted ? "Start with Pro" : "Start for free"}
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- Final call to action ---------- */

function FinalCta() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="rounded-2xl bg-brand-600 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight">Stop answering the same questions.</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            Upload your documents and let DocChat handle the rest, with a source for every answer.
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-block rounded-lg bg-white px-5 py-3 font-medium text-brand-700 hover:bg-brand-50"
          >
            Get started for free
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------- Shared ---------- */

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold text-brand-600">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-3 text-slate-600">{text}</p>
    </div>
  );
}
