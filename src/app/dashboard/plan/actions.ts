"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

const DEMO_BILLING = "Billing is turned off in the demo account. Create a free account to try upgrading.";
import { createClient } from "@/lib/supabase/server";
import { getStripe, getUserPlan, planById } from "@/lib/billing";

export type BillingState = { error?: string };

/**
 * "Upgrade to Pro": creates a Stripe Checkout page and sends the user there.
 * After paying, Stripe sends them back to /dashboard/plan and calls our
 * webhook, which switches their plan to Pro.
 */
export async function startCheckout(): Promise<BillingState> {
  const user = await getCurrentUser();
  if (user.isDemo) return { error: DEMO_BILLING };
  const supabase = await createClient();
  const current = await getUserPlan(supabase);
  if (current.plan.id === "pro") return { error: "You are already on the Pro plan." };

  const pro = planById("pro");
  const origin = (await headers()).get("origin") ?? "";

  let url: string | null;
  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          quantity: 1,
          // The price is defined here (from src/lib/plans.ts), so no Product
          // needs to be created in the Stripe dashboard first.
          price_data: {
            currency: "usd",
            unit_amount: pro.price * 100, // in cents
            recurring: { interval: "month" },
            product_data: { name: `DocChat ${pro.name}` },
          },
        },
      ],
      client_reference_id: user.id, // tells the webhook whose plan to change
      subscription_data: { metadata: { user_id: user.id } },
      ...(current.stripeCustomerId ? { customer: current.stripeCustomerId } : { customer_email: user.email }),
      // Stripe fills in {CHECKOUT_SESSION_ID}, so the plan page knows which payment to wait for.
      success_url: `${origin}/dashboard/plan?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/dashboard/plan`,
    });
    url = session.url;
  } catch (error) {
    console.error("Stripe checkout failed:", error);
    return { error: "The payment page could not be opened. Try again in a minute." };
  }

  if (!url) return { error: "The payment page could not be opened. Try again in a minute." };
  redirect(url);
}

/** "Manage billing": Stripe's own page to change the card or cancel. */
export async function openBillingPortal(): Promise<BillingState> {
  if ((await getCurrentUser()).isDemo) return { error: DEMO_BILLING };
  const supabase = await createClient();
  const { stripeCustomerId } = await getUserPlan(supabase);
  if (!stripeCustomerId) return { error: "There is no billing account yet. Upgrade to Pro first." };

  const origin = (await headers()).get("origin") ?? "";
  let url: string;
  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: `${origin}/dashboard/plan`,
    });
    url = session.url;
  } catch (error) {
    console.error("Stripe billing portal failed:", error);
    return { error: "The billing page could not be opened. Try again in a minute." };
  }
  redirect(url);
}
