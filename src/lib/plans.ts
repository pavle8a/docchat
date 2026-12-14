/**
 * The two subscription plans. Kept in one place so the landing page,
 * the pricing page and (later) the usage limits all agree.
 */
export type PlanId = "free" | "pro";

export type Plan = {
  id: PlanId;
  name: string;
  price: number; // US dollars per month
  description: string;
  features: string[];
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    description: "Try DocChat with a few documents.",
    features: [
      "Up to 3 PDF documents",
      "20 questions per day",
      "Answers with sources",
      "Email support",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: 19,
    description: "For teams that answer questions every day.",
    features: [
      "Up to 50 PDF documents",
      "500 questions per day",
      "Answers with sources",
      "Priority support",
    ],
  },
];
