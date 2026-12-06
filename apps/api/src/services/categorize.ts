import { Category, CategoryType } from "@prisma/client";
import { prisma } from "../lib/prisma";

interface Rule {
  kw: string[];
  cat: string;
  type: CategoryType;
}

const RULES: Rule[] = [
  { kw: ["uber", "ola", "lyft", "metro", "fuel", "petrol", "diesel", "flight", "train"], cat: "Transport", type: "EXPENSE" },
  { kw: ["zomato", "swiggy", "cafe", "coffee", "restaurant", "starbucks", "dinner", "lunch", "grocery", "bakery"], cat: "Food", type: "EXPENSE" },
  { kw: ["amazon", "flipkart", "myntra", "mall", "store", "ikea", "apple"], cat: "Shopping", type: "EXPENSE" },
  { kw: ["rent", "lease", "maintenance", "mortgage", "apartment"], cat: "Housing", type: "EXPENSE" },
  { kw: ["electricity", "water", "internet", "wifi", "broadband", "phone", "gas"], cat: "Utilities", type: "EXPENSE" },
  { kw: ["netflix", "spotify", "icloud", "hosting", "subscription", "saas", "prime"], cat: "Subscriptions", type: "EXPENSE" },
  { kw: ["salary", "payroll", "stipend", "bonus"], cat: "Salary", type: "INCOME" },
  { kw: ["freelance", "consulting", "invoice", "payout", "dividend"], cat: "Freelance", type: "INCOME" },
];

/**
 * Rule-based classifier with a lightweight keyword-similarity fallback stub
 * where an ML/embedding model can be plugged in later.
 */
export function suggestCategory(desc: string): string | null {
  const normalized = (desc || "").toLowerCase();
  if (!normalized.trim()) return null;

  for (const r of RULES) {
    if (r.kw.some((k) => normalized.includes(k))) {
      return r.cat;
    }
  }

  // Lightweight ML stub: token overlap scoring placeholder
  const tokens = normalized.split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.includes("tax") || tokens.includes("fee")) return "Utilities";
  return null;
}

export async function resolveCategoryForUser(
  userId: string,
  description: string,
  preferredType?: CategoryType
): Promise<Category | null> {
  const suggestedName = suggestCategory(description);
  if (!suggestedName) return null;

  const categories = await prisma.category.findMany({ where: { userId } });
  const match = categories.find((c) => {
    const sameName = c.name.toLowerCase() === suggestedName.toLowerCase();
    const sameType = preferredType ? c.type === preferredType : true;
    return sameName && sameType;
  });

  return match ?? null;
}
