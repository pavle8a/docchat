import "server-only";
import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PLANS, type Plan } from "./plans";

/**
 * Stripe (TEST mode) for the Pro plan, and the user's current plan.
 * Keys come from .env.local / Vercel: STRIPE_SECRET_KEY ("sk_test_...") and
 * STRIPE_WEBHOOK_SECRET ("whsec_..."). Both are secrets: server only.
 */

/** Created on first use, so a missing key only breaks billing, not the build. */
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set. Add it to .env.local (and to Vercel as a Secret).");
  return new Stripe(key);
}

export function planById(id: string | null | undefined): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS.find((p) => p.id === "free")!;
}

/** The logged-in user's plan. No subscriptions row means the Free plan. */
export async function getUserPlan(supabase: SupabaseClient) {
  const { data } = await supabase
    .from("subscriptions")
    .select("plan, status, stripe_customer_id, stripe_subscription_id")
    .maybeSingle<{
      plan: string;
      status: string | null;
      stripe_customer_id: string | null;
      stripe_subscription_id: string | null;
    }>();
  return {
    plan: planById(data?.plan),
    status: data?.status ?? null,
    stripeCustomerId: data?.stripe_customer_id ?? null,
    stripeSubscriptionId: data?.stripe_subscription_id ?? null,
  };
}

/**
 * After paying, the user lands back on our site before Stripe's webhook has
 * saved the new subscription. True while that checkout's subscription is
 * paid in Stripe but not yet the one saved in our database.
 */
export async function isUpgradePending(sessionId: string, userId: string, savedSubscriptionId: string | null) {
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
    return (
      session.client_reference_id === userId &&
      session.status === "complete" &&
      subscriptionId !== savedSubscriptionId
    );
  } catch {
    return false; // unknown or fake session id: show no notice
  }
}

/** Stripe subscription statuses that still give access to Pro. */
export function isPaidStatus(status: Stripe.Subscription.Status) {
  return status === "active" || status === "trialing" || status === "past_due";
}
