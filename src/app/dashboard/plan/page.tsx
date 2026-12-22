import { Suspense } from "react";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getUserPlan, isUpgradePending } from "@/lib/billing";
import { PLANS, type Plan } from "@/lib/plans";
import { RefreshWhileProcessing } from "../refresh";
import { BillingButton } from "./billing-button";

export const metadata: Metadata = { title: "Plan | DocChat" };

/**
 * The plan page: the user's current plan, what each plan includes, and the
 * button to upgrade (Stripe Checkout) or manage billing (Stripe portal).
 */
export default function PlanPage({ searchParams }: PageProps<"/dashboard/plan">) {
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Plan</h1>
      <p className="mt-1 text-sm text-ink-2">
        Your plan and billing. Payments run in Stripe test mode: pay with card 4242 4242 4242 4242, any
        future date and any CVC.
      </p>
      <div className="mt-8">
        <Suspense fallback={<PlanSkeleton />}>
          <PlanDetails searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function PlanDetails({ searchParams }: { searchParams: PageProps<"/dashboard/plan">["searchParams"] }) {
  const user = await getCurrentUser();
  const { session_id } = await searchParams;
  const supabase = await createClient();
  const { plan, stripeSubscriptionId } = await getUserPlan(supabase);
  const { count } = await supabase.from("documents").select("id", { count: "exact", head: true });

  // Back from Stripe Checkout: is this payment saved yet? (Checked with Stripe,
  // so the notice disappears once the plan is saved, and stays gone after a cancel.)
  const justPaid = typeof session_id === "string";
  const waiting =
    justPaid && plan.id === "free" && (await isUpgradePending(session_id, user.id, stripeSubscriptionId));

  return (
    <div className="space-y-8">
      {waiting && (
        <p className="flex items-center gap-2 text-sm text-ink-2">
          <span aria-hidden className="size-1.5 rounded-full bg-warning" />
          Payment received. Switching your plan to Pro…
          <RefreshWhileProcessing />
        </p>
      )}
      {justPaid && plan.id === "pro" && (
        <p className="flex items-center gap-2 text-sm text-success">
          <span aria-hidden className="size-1.5 rounded-full bg-success" />
          You are on the Pro plan now.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <dl className="grid grid-cols-2 gap-x-12 gap-y-1">
          <dt className="text-xs text-ink-3">Current plan</dt>
          <dt className="text-xs text-ink-3">Documents</dt>
          <dd className="font-display text-xl font-semibold">{plan.name}</dd>
          <dd className="text-xl tabular-nums">
            <span className="font-semibold text-accent">{count ?? 0}</span>
            <span className="text-ink-3"> of {plan.documentLimit}</span>
          </dd>
        </dl>
        {user.isDemo ? (
          <p className="max-w-xs text-sm text-ink-2">Billing is turned off in the demo account.</p>
        ) : (
          <BillingButton kind={plan.id === "pro" ? "manage" : "upgrade"} />
        )}
      </div>

      <PlanTable current={plan} />
    </div>
  );
}

function PlanTable({ current }: { current: Plan }) {
  const rows: { label: string; value: (plan: Plan) => string }[] = [
    { label: "Price", value: (p) => (p.price === 0 ? "$0" : `$${p.price} per month`) },
    { label: "Documents", value: (p) => `Up to ${p.documentLimit}` },
    { label: "Questions per day", value: (p) => String(p.dailyQuestionLimit) },
    { label: "Support", value: (p) => p.support },
  ];

  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-md text-sm">
        <thead className="bg-surface text-left text-xs font-medium text-ink-3">
          <tr>
            <th className="w-1/3 px-4 py-3 font-medium">
              <span className="sr-only">Feature</span>
            </th>
            {PLANS.map((plan) => (
              <th key={plan.id} className="px-4 py-3 font-medium">
                {plan.name}
                {plan.id === current.id && (
                  <span className="ml-2 rounded-sm border border-accent bg-accent-soft px-1 text-accent">
                    Current
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-line">
              <td className="px-4 py-3 text-ink-2">{row.label}</td>
              {PLANS.map((plan) => (
                <td key={plan.id} className="px-4 py-3 tabular-nums">
                  {row.value(plan)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PlanSkeleton() {
  return (
    <div className="space-y-8" aria-label="Loading plan">
      <div className="h-12 w-64 animate-pulse rounded-sm bg-surface motion-reduce:animate-none" />
      <div className="h-48 animate-pulse rounded-lg bg-surface motion-reduce:animate-none" />
    </div>
  );
}
