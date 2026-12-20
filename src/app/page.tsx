import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ChatPreview } from "@/components/chat-preview";
import { DemoButton } from "@/components/demo-button";
import { buttonClass } from "@/components/ui/button";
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
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold sm:text-4xl">
          Answer resident questions from your own documents.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-ink-2">
          Upload your handbook, fee schedule and maintenance FAQ. DocChat answers in plain English,
          cites the exact section, and says so when your documents don&apos;t cover a question.
        </p>
        <div className="mt-8 flex flex-wrap items-start gap-3">
          <Link href="/signup" className={`${buttonClass("primary")} max-sm:h-10`}>
            Start for free
          </Link>
          <DemoButton />
        </div>
        <p className="mt-3 text-sm text-ink-3">
          Free plan, no credit card. Or try the demo: a property manager&apos;s handbook, fee schedule and
          maintenance FAQ, ready to ask.
        </p>
      </div>

      <div className="mt-12 lg:mt-16">
        <ChatPreview />
        <p className="mt-3 text-xs text-ink-3">
          Try it: click the numbered citations to see the source text.
        </p>
      </div>
    </section>
  );
}

/* ---------- Shared section layout: heading on the left, content on the right ---------- */

function Section({
  id,
  title,
  intro,
  children,
}: {
  id?: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-14 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-4">
          <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
          <p className="mt-4 text-base text-ink-2">{intro}</p>
        </div>
        <div className="min-w-0 lg:col-span-8">{children}</div>
      </div>
    </section>
  );
}

/* ---------- Features ---------- */

const features = [
  {
    title: "Answers only from your documents",
    text: "DocChat doesn't use outside knowledge. Every answer is built from the PDFs you uploaded.",
  },
  {
    title: "A citation for every claim",
    text: "Numbered citations sit inside the answer. Click one to read the exact section it came from.",
  },
  {
    title: "Says when it doesn't know",
    text: "If your documents don't cover a question, DocChat tells the resident instead of guessing.",
  },
  {
    title: "Emergency instructions first",
    text: "For a gas smell or a flood, the answer starts with the emergency steps from your documents.",
  },
  {
    title: "Questions across documents",
    text: "“What does a dog cost and what are the rules?” pulls from your fee schedule and handbook together.",
  },
  {
    title: "Private to your account",
    text: "Each account sees only its own documents, enforced by the database, not just the app.",
  },
];

function Features() {
  return (
    <Section
      id="features"
      title="Built for questions with one right answer"
      intro="Rent due dates, pet fees, quiet hours, repair times. The answers are already in your documents."
    >
      <dl className="grid gap-x-12 sm:grid-cols-2">
        {features.map((feature) => (
          <div key={feature.title} className="border-t border-line py-6">
            <dt className="text-base font-semibold">{feature.title}</dt>
            <dd className="mt-2 text-sm text-ink-2">{feature.text}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

/* ---------- How it works (a real sequence, so the steps are numbered) ---------- */

const steps = [
  {
    title: "Upload your PDFs",
    text: "DocChat splits each document at its section headings, so a fee table stays together with its heading.",
  },
  {
    title: "Residents or staff ask a question",
    text: "In plain English, the way they would ask at the front desk.",
  },
  {
    title: "DocChat answers with sources",
    text: "It finds the most relevant sections across all your documents and writes a short answer that cites them.",
  },
];

function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      title="From PDF to answer in three steps"
      intro="No training and no setup call. If you have the documents, you're ready."
    >
      <ol>
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="grid grid-cols-[32px_1fr] gap-4 border-t border-line py-6 sm:grid-cols-[48px_1fr]"
          >
            <span className="font-display text-xl font-semibold tabular-nums text-accent">
              {index + 1}
            </span>
            <div>
              <h3 className="text-base font-semibold">{step.title}</h3>
              <p className="mt-2 max-w-xl text-sm text-ink-2">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/* ---------- Pricing preview: a comparison table ---------- */

function PricingPreview() {
  const rows: { label: string; value: (plan: (typeof PLANS)[number]) => string }[] = [
    { label: "Documents", value: (p) => `Up to ${p.documentLimit}` },
    { label: "Questions per day", value: (p) => String(p.dailyQuestionLimit) },
    { label: "Answers with citations", value: () => "Included" },
    { label: "Support", value: (p) => p.support },
  ];

  return (
    <Section
      id="pricing"
      title="Simple pricing"
      intro="Start on the free plan. Upgrade when your team needs more documents or questions."
    >
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="align-top">
              <th className="w-1/4 p-3 font-normal sm:w-1/3 sm:p-4" />
              {PLANS.map((plan) => (
                <th
                  key={plan.id}
                  scope="col"
                  className={`p-3 font-normal sm:p-4 ${plan.id === "pro" ? "border-t-2 border-accent bg-surface" : ""}`}
                >
                  <span className="block font-display text-xl font-semibold">{plan.name}</span>
                  <span className="mt-2 block">
                    <span className="font-display text-3xl font-bold tabular-nums">
                      ${plan.price}
                    </span>
                    <span className="whitespace-nowrap text-ink-3"> / month</span>
                  </span>
                  <span className="mt-2 block text-xs text-ink-3">{plan.description}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-line">
                <th scope="row" className="px-3 py-3 font-normal text-ink-2 sm:px-4">
                  {row.label}
                </th>
                {PLANS.map((plan) => (
                  <td
                    key={plan.id}
                    className={`px-3 py-3 tabular-nums sm:px-4 ${plan.id === "pro" ? "bg-surface" : ""}`}
                  >
                    {row.value(plan)}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-line">
              <td className="p-3 sm:p-4" />
              {PLANS.map((plan) => (
                <td key={plan.id} className={`p-3 sm:p-4 ${plan.id === "pro" ? "bg-surface" : ""}`}>
                  <Link
                    href="/signup"
                    className={buttonClass(plan.id === "pro" ? "primary" : "secondary", "sm")}
                  >
                    {plan.id === "pro" ? "Start with Pro" : "Start for free"}
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Section>
  );
}

/* ---------- Final call to action ---------- */

function FinalCta() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-20 sm:px-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold sm:text-3xl">Stop answering the same questions.</h2>
          <p className="mt-4 text-base text-ink-2">
            Create a free account, upload your first PDF, and ask it something.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <Link href="/signup" className={`${buttonClass("primary")} max-sm:h-10`}>
            Start for free
          </Link>
          <DemoButton />
        </div>
      </div>
    </section>
  );
}
