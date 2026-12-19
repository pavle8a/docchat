import type Stripe from "stripe";
import { getStripe, isPaidStatus } from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/stripe/webhook: Stripe calls this when a payment or subscription
 * changes. We check the signature (so only Stripe can call it), then switch
 * the user's plan in the subscriptions table:
 * - checkout.session.completed      → Pro (the user just paid)
 * - customer.subscription.updated   → Pro while active, Free otherwise
 * - customer.subscription.deleted   → Free (the subscription ended)
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) {
    console.error("Stripe webhook: STRIPE_WEBHOOK_SECRET or the signature header is missing.");
    return Response.json({ error: "Not configured" }, { status: 400 });
  }

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    // Needs the raw body exactly as Stripe sent it, not parsed JSON.
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch (error) {
    console.error("Stripe webhook: invalid signature.", error);
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const save = async (row: Record<string, unknown>) => {
    const { error } = await createAdminClient()
      .from("subscriptions")
      .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) throw new Error(`Saving the subscription failed: ${error.message}`);
  };

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      // We put the user's id on the checkout session when it was created.
      if (session.mode === "subscription" && session.client_reference_id) {
        await save({
          user_id: session.client_reference_id,
          plan: "pro",
          status: "active",
          stripe_customer_id: idOf(session.customer),
          stripe_subscription_id: idOf(session.subscription),
        });
      }
    } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const subscription = event.data.object;
      const userId = subscription.metadata.user_id;
      if (userId) {
        const paid = event.type === "customer.subscription.updated" && isPaidStatus(subscription.status);
        await save({
          user_id: userId,
          plan: paid ? "pro" : "free",
          status: subscription.status,
          stripe_customer_id: idOf(subscription.customer),
          stripe_subscription_id: subscription.id,
        });
      }
    }
  } catch (error) {
    // A 500 makes Stripe retry the event later.
    console.error("Stripe webhook failed:", error);
    return Response.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return Response.json({ received: true });
}

/** Stripe fields like `customer` are either an id or the full object. */
function idOf(value: string | { id: string } | null) {
  return typeof value === "string" ? value : (value?.id ?? null);
}
