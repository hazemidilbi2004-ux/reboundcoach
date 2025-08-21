// src/plans.js
export const PLAN_KEYS = { FREE: "free", PREMIUM: "premium" };

export const PLANS = [
  {
    key: PLAN_KEYS.FREE,
    name: "Free",
    priceDisplay: "$0",
    priceMonthly: 0,
    popular: false,
    badgeText: undefined,
    limits: { maxFiles: 3 },
    perks: ["3 files", "Basic notes & quizzes", "XP & streaks"],
  },
  {
    key: PLAN_KEYS.PREMIUM,
    name: "Premium",
    priceDisplay: "$10/mo",
    priceMonthly: 10,
    popular: true,
    badgeText: "Popular",
    limits: { maxFiles: Infinity },
    perks: [
      "Unlimited files",
      "Weakness tracking",
      "Goals & reminders",
      "Sync across devices",
    ],
  },
];

export const PLANS_BY_KEY = Object.fromEntries(PLANS.map((p) => [p.key, p]));
export const DEFAULT_PLAN = PLAN_KEYS.FREE;

export function isPremium(plan) {
  return plan === PLAN_KEYS.PREMIUM || plan === "premium";
}
export function getPlan(planKey) {
  return PLANS_BY_KEY[planKey] ?? PLANS_BY_KEY[DEFAULT_PLAN];
}
export function getLimit(planKey, limitName) {
  const plan = getPlan(planKey);
  const value = plan?.limits?.[limitName];
  return value === undefined ? Infinity : value;
}
