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
  documentLimit: number;
  dailyQuestionLimit: number;
  support: string;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    description: "For trying DocChat with a few documents.",
    documentLimit: 3,
    dailyQuestionLimit: 20,
    support: "Email",
  },
  {
    id: "pro",
    name: "Pro",
    price: 19,
    description: "For teams answering questions every day.",
    documentLimit: 50,
    dailyQuestionLimit: 500,
    support: "Priority email",
  },
];
