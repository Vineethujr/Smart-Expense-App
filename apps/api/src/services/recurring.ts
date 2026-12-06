import { prisma } from "../lib/prisma";
import { convertToBase } from "../lib/currency";
import { getPeriodRange } from "../routes/budgets";

export function computeNextRun(pattern: string, fromDate: Date): Date {
  const next = new Date(fromDate);
  const p = pattern.toLowerCase();
  if (p.startsWith("weekly")) {
    next.setDate(next.getDate() + 7);
    return next;
  }
  if (p.startsWith("daily")) {
    next.setDate(next.getDate() + 1);
    return next;
  }
  // Default monthly (supports "monthly:1" or cron-like monthly strings)
  next.setMonth(next.getMonth() + 1);
  return next;
}

export async function evaluateBudgetNudges(userIds?: string[]): Promise<number> {
  const budgets = await prisma.budget.findMany({
    where: userIds && userIds.length > 0 ? { userId: { in: userIds } } : undefined,
    include: { category: true },
  });

  let createdCount = 0;

  for (const budget of budgets) {
    const { start, end } = getPeriodRange(budget.period);
    const agg = await prisma.transaction.aggregate({
      where: {
        userId: budget.userId,
        type: "EXPENSE",
        ...(budget.categoryId ? { categoryId: budget.categoryId } : {}),
        date: { gte: start, lte: end },
      },
      _sum: { amountBase: true },
    });

    const spent = Number(agg._sum.amountBase || 0);
    const { amountBase: limitBase, baseCurrency } = await convertToBase(
      budget.userId,
      Number(budget.amount),
      budget.currency
    );

    if (limitBase <= 0) continue;
    const pct = Math.round((spent / limitBase) * 100);
    if (pct < 80) continue;

    const label = budget.category?.name || "Overall";
    const title = `Budget alert: ${label} at ${pct}%`;

    const existingAlert = await prisma.notification.findFirst({
      where: {
        userId: budget.userId,
        title: { startsWith: `Budget alert: ${label}` },
        createdAt: { gte: start },
      },
    });

    if (!existingAlert) {
      await prisma.notification.create({
        data: {
          userId: budget.userId,
          title,
          message: `You have spent ${spent.toFixed(2)} ${baseCurrency} of your ${limitBase.toFixed(2)} ${baseCurrency} ${budget.period} ${label} budget.`,
          type: pct >= 100 ? "BUDGET_EXCEEDED" : "BUDGET_ALERT",
        },
      });
      createdCount++;
    }
  }

  return createdCount;
}

export async function processDueRecurringRules(now = new Date()): Promise<{
  processed: number;
  notificationsCreated: number;
}> {
  const dueRules = await prisma.recurringRule.findMany({
    where: { active: true, nextRun: { lte: now } },
  });

  const touchedUsers = new Set<string>();

  for (const rule of dueRules) {
    const amount = Math.abs(Number(rule.amount));
    const { amountBase } = await convertToBase(rule.userId, amount, rule.currency);

    await prisma.transaction.create({
      data: {
        userId: rule.userId,
        type: rule.type,
        amount,
        currency: rule.currency,
        amountBase,
        categoryId: rule.categoryId,
        date: now,
        description: rule.description || "Recurring transaction",
        source: "manual",
        recurringId: rule.id,
      },
    });

    const nextRun = computeNextRun(rule.pattern, now);
    await prisma.recurringRule.update({
      where: { id: rule.id },
      data: { nextRun },
    });

    touchedUsers.add(rule.userId);
  }

  const notificationsCreated = await evaluateBudgetNudges(Array.from(touchedUsers));
  return { processed: dueRules.length, notificationsCreated };
}
