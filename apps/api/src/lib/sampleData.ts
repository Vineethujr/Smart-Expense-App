import { CategoryType } from "@prisma/client";
import { convertAmount } from "./fx";

export const DEMO_USER_EMAIL = "demo@smartexpense.app";
export const DEMO_USER_PASSWORD = "DemoPass123!";

export const DEFAULT_CATEGORIES: Array<{ name: string; type: CategoryType; icon: string }> = [
  { name: "Food", type: "EXPENSE", icon: "utensils" },
  { name: "Transport", type: "EXPENSE", icon: "car" },
  { name: "Shopping", type: "EXPENSE", icon: "shopping-bag" },
  { name: "Housing", type: "EXPENSE", icon: "home" },
  { name: "Utilities", type: "EXPENSE", icon: "zap" },
  { name: "Subscriptions", type: "EXPENSE", icon: "repeat" },
  { name: "Health", type: "EXPENSE", icon: "heart" },
  { name: "Travel", type: "EXPENSE", icon: "plane" },
  { name: "Salary", type: "INCOME", icon: "briefcase" },
  { name: "Freelance", type: "INCOME", icon: "laptop" },
];

export interface SampleTxnSeed {
  type: CategoryType;
  amount: number;
  currency: string;
  description: string;
  category: string;
  monthsAgo: number;
  dayOfMonth: number;
  source: "manual" | "csv" | "ocr";
}

export function buildSampleTransactions(now = new Date(), baseCurrency = "INR") {
  const specs: SampleTxnSeed[] = [
    // Current month (monthsAgo: 0)
    { type: "INCOME", amount: 92000, currency: "INR", description: "Monthly Salary Credit", category: "Salary", monthsAgo: 0, dayOfMonth: 1, source: "csv" },
    { type: "INCOME", amount: 220, currency: "USD", description: "Freelance UI Audit", category: "Freelance", monthsAgo: 0, dayOfMonth: 2, source: "manual" },
    { type: "EXPENSE", amount: 18500, currency: "INR", description: "Apartment Rent", category: "Housing", monthsAgo: 0, dayOfMonth: 1, source: "manual" },
    { type: "EXPENSE", amount: 2450, currency: "INR", description: "Electricity & Water Bill", category: "Utilities", monthsAgo: 0, dayOfMonth: 2, source: "csv" },
    { type: "EXPENSE", amount: 999, currency: "INR", description: "Fiber Broadband WiFi", category: "Utilities", monthsAgo: 0, dayOfMonth: 3, source: "manual" },
    { type: "EXPENSE", amount: 1890, currency: "INR", description: "Weekly Groceries & Produce", category: "Food", monthsAgo: 0, dayOfMonth: 2, source: "csv" },
    { type: "EXPENSE", amount: 1450, currency: "INR", description: "Swiggy Team Lunch", category: "Food", monthsAgo: 0, dayOfMonth: 3, source: "csv" },
    { type: "EXPENSE", amount: 1780, currency: "INR", description: "Zomato Weekend Dinner", category: "Food", monthsAgo: 0, dayOfMonth: 4, source: "ocr" },
    { type: "EXPENSE", amount: 15, currency: "USD", description: "Cloud Hosting Subscription", category: "Subscriptions", monthsAgo: 0, dayOfMonth: 2, source: "manual" },
    { type: "EXPENSE", amount: 499, currency: "INR", description: "Spotify & Music Plan", category: "Subscriptions", monthsAgo: 0, dayOfMonth: 3, source: "csv" },
    { type: "EXPENSE", amount: 1250, currency: "INR", description: "Uber Airport & City Rides", category: "Transport", monthsAgo: 0, dayOfMonth: 3, source: "csv" },
    { type: "EXPENSE", amount: 950, currency: "INR", description: "Metro Card & Fuel Top-up", category: "Transport", monthsAgo: 0, dayOfMonth: 4, source: "manual" },
    { type: "EXPENSE", amount: 4850, currency: "INR", description: "Amazon Desk Accessories", category: "Shopping", monthsAgo: 0, dayOfMonth: 4, source: "csv" },
    { type: "EXPENSE", amount: 1800, currency: "INR", description: "Gym & Wellness Membership", category: "Health", monthsAgo: 0, dayOfMonth: 1, source: "manual" },

    // 1 month ago
    { type: "INCOME", amount: 92000, currency: "INR", description: "Monthly Salary Credit", category: "Salary", monthsAgo: 1, dayOfMonth: 1, source: "csv" },
    { type: "INCOME", amount: 15000, currency: "INR", description: "Consulting Retainer", category: "Freelance", monthsAgo: 1, dayOfMonth: 18, source: "manual" },
    { type: "EXPENSE", amount: 18500, currency: "INR", description: "Apartment Rent", category: "Housing", monthsAgo: 1, dayOfMonth: 2, source: "manual" },
    { type: "EXPENSE", amount: 5400, currency: "INR", description: "Restaurants & Coffee", category: "Food", monthsAgo: 1, dayOfMonth: 14, source: "csv" },
    { type: "EXPENSE", amount: 3100, currency: "INR", description: "Electricity & Gas", category: "Utilities", monthsAgo: 1, dayOfMonth: 10, source: "csv" },
    { type: "EXPENSE", amount: 6900, currency: "INR", description: "Flipkart Home Essentials", category: "Shopping", monthsAgo: 1, dayOfMonth: 20, source: "csv" },
    { type: "EXPENSE", amount: 15, currency: "USD", description: "Cloud Hosting Subscription", category: "Subscriptions", monthsAgo: 1, dayOfMonth: 5, source: "manual" },
    { type: "EXPENSE", amount: 2600, currency: "INR", description: "Cab & Train Commute", category: "Transport", monthsAgo: 1, dayOfMonth: 22, source: "ocr" },

    // 2 months ago
    { type: "INCOME", amount: 88000, currency: "INR", description: "Monthly Salary Credit", category: "Salary", monthsAgo: 2, dayOfMonth: 1, source: "csv" },
    { type: "EXPENSE", amount: 18500, currency: "INR", description: "Apartment Rent", category: "Housing", monthsAgo: 2, dayOfMonth: 2, source: "manual" },
    { type: "EXPENSE", amount: 4950, currency: "INR", description: "Zomato & Groceries", category: "Food", monthsAgo: 2, dayOfMonth: 12, source: "csv" },
    { type: "EXPENSE", amount: 140, currency: "EUR", description: "Weekend Flight Booking", category: "Travel", monthsAgo: 2, dayOfMonth: 15, source: "manual" },
    { type: "EXPENSE", amount: 2900, currency: "INR", description: "Utilities & Broadband", category: "Utilities", monthsAgo: 2, dayOfMonth: 9, source: "csv" },
    { type: "EXPENSE", amount: 1800, currency: "INR", description: "Gym Membership", category: "Health", monthsAgo: 2, dayOfMonth: 4, source: "manual" },

    // 3 months ago
    { type: "INCOME", amount: 88000, currency: "INR", description: "Monthly Salary Credit", category: "Salary", monthsAgo: 3, dayOfMonth: 1, source: "csv" },
    { type: "INCOME", amount: 180, currency: "USD", description: "Freelance API Integration", category: "Freelance", monthsAgo: 3, dayOfMonth: 21, source: "manual" },
    { type: "EXPENSE", amount: 18500, currency: "INR", description: "Apartment Rent", category: "Housing", monthsAgo: 3, dayOfMonth: 2, source: "manual" },
    { type: "EXPENSE", amount: 5200, currency: "INR", description: "Cafe & Dining Out", category: "Food", monthsAgo: 3, dayOfMonth: 16, source: "ocr" },
    { type: "EXPENSE", amount: 4200, currency: "INR", description: "Amazon Electronics", category: "Shopping", monthsAgo: 3, dayOfMonth: 19, source: "csv" },
    { type: "EXPENSE", amount: 2400, currency: "INR", description: "Uber & Metro Travel", category: "Transport", monthsAgo: 3, dayOfMonth: 11, source: "csv" },

    // 4 months ago
    { type: "INCOME", amount: 85000, currency: "INR", description: "Monthly Salary Credit", category: "Salary", monthsAgo: 4, dayOfMonth: 1, source: "csv" },
    { type: "EXPENSE", amount: 18500, currency: "INR", description: "Apartment Rent", category: "Housing", monthsAgo: 4, dayOfMonth: 2, source: "manual" },
    { type: "EXPENSE", amount: 4600, currency: "INR", description: "Groceries & Meal Prep", category: "Food", monthsAgo: 4, dayOfMonth: 14, source: "csv" },
    { type: "EXPENSE", amount: 65, currency: "GBP", description: "Online Course & Books", category: "Shopping", monthsAgo: 4, dayOfMonth: 20, source: "manual" },
    { type: "EXPENSE", amount: 2750, currency: "INR", description: "Electricity & Internet", category: "Utilities", monthsAgo: 4, dayOfMonth: 8, source: "csv" },

    // 5 months ago
    { type: "INCOME", amount: 85000, currency: "INR", description: "Monthly Salary Credit", category: "Salary", monthsAgo: 5, dayOfMonth: 1, source: "csv" },
    { type: "EXPENSE", amount: 18500, currency: "INR", description: "Apartment Rent", category: "Housing", monthsAgo: 5, dayOfMonth: 2, source: "manual" },
    { type: "EXPENSE", amount: 4300, currency: "INR", description: "Swiggy & Cafe Orders", category: "Food", monthsAgo: 5, dayOfMonth: 17, source: "csv" },
    { type: "EXPENSE", amount: 3100, currency: "INR", description: "Fuel & Highway Tolls", category: "Transport", monthsAgo: 5, dayOfMonth: 23, source: "manual" },
    { type: "EXPENSE", amount: 1800, currency: "INR", description: "Dental Checkup", category: "Health", monthsAgo: 5, dayOfMonth: 12, source: "ocr" },
  ];

  return specs.map((s) => {
    const targetMonth = new Date(now.getFullYear(), now.getMonth() - s.monthsAgo, 1);
    const maxDay =
      s.monthsAgo === 0
        ? Math.max(1, now.getDate())
        : new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
    const clampedDay = Math.min(s.dayOfMonth, maxDay);
    const date = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), clampedDay, 10, 30, 0);

    return {
      ...s,
      date,
      amountBase: convertAmount(s.amount, s.currency, baseCurrency),
    };
  });
}

export function buildSampleBudgets(now = new Date()) {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  return [
    { category: "Food", period: "monthly", amount: 6000, currency: "INR", startOn: monthStart },
    { category: "Subscriptions", period: "monthly", amount: 1500, currency: "INR", startOn: monthStart },
    { category: "Shopping", period: "monthly", amount: 8000, currency: "INR", startOn: monthStart },
    { category: "Transport", period: "monthly", amount: 4000, currency: "INR", startOn: monthStart },
  ];
}

export function buildSampleRecurringRules(now = new Date()) {
  const nextMonthFirst = new Date(now.getFullYear(), now.getMonth() + 1, 1, 9, 0, 0);
  const inDays = (days: number) => new Date(now.getTime() + days * 86_400_000);

  return [
    {
      pattern: "monthly:1",
      type: "EXPENSE" as CategoryType,
      amount: 18500,
      currency: "INR",
      category: "Housing",
      description: "Apartment Rent",
      nextRun: nextMonthFirst,
      active: true,
    },
    {
      pattern: "monthly:1",
      type: "EXPENSE" as CategoryType,
      amount: 15,
      currency: "USD",
      category: "Subscriptions",
      description: "Cloud Hosting Subscription",
      nextRun: inDays(7),
      active: true,
    },
    {
      pattern: "monthly:1",
      type: "EXPENSE" as CategoryType,
      amount: 999,
      currency: "INR",
      category: "Utilities",
      description: "Fiber Broadband WiFi",
      nextRun: inDays(5),
      active: true,
    },
    {
      pattern: "monthly:1",
      type: "EXPENSE" as CategoryType,
      amount: 1800,
      currency: "INR",
      category: "Health",
      description: "Gym & Wellness Membership",
      nextRun: inDays(14),
      active: true,
    },
  ];
}
