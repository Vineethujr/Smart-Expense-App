import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../lib/errors";
import { AuthedRequest } from "../middleware/auth";
import { getPeriodRange } from "./budgets";
import { convertToBase } from "../lib/currency";

const router = Router();

router.get(
  "/summary",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const period = req.query.period === "weekly" ? "weekly" : "monthly";
    const { start, end } = getPeriodRange(period);

    const txns = await prisma.transaction.findMany({
      where: { userId, date: { gte: start, lte: end } },
      select: { type: true, amountBase: true },
    });

    let monthIncome = 0;
    let monthSpend = 0;

    for (const t of txns) {
      const val = Number(t.amountBase);
      if (t.type === "INCOME") {
        monthIncome += Math.abs(val);
      } else {
        monthSpend += Math.abs(val);
      }
    }

    res.json({
      monthIncome: Number(monthIncome.toFixed(2)),
      monthSpend: Number(monthSpend.toFixed(2)),
      net: Number((monthIncome - monthSpend).toFixed(2)),
    });
  })
);

router.get(
  "/cashflow",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const months = Math.min(12, Math.max(1, Number(req.query.months || 6)));
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1, 0, 0, 0, 0);

    const txns = await prisma.transaction.findMany({
      where: { userId, date: { gte: start } },
      select: { type: true, amountBase: true, date: true },
      orderBy: { date: "asc" },
    });

    const buckets = new Map<string, { label: string; income: number; expense: number; net: number }>();
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      buckets.set(key, { label, income: 0, expense: 0, net: 0 });
    }

    for (const t of txns) {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = buckets.get(key);
      if (!entry) continue;
      const val = Math.abs(Number(t.amountBase));
      if (t.type === "INCOME") entry.income += val;
      else entry.expense += val;
      entry.net = Number((entry.income - entry.expense).toFixed(2));
    }

    const series = Array.from(buckets.values()).map((b) => ({
      ...b,
      income: Number(b.income.toFixed(2)),
      expense: Number(b.expense.toFixed(2)),
      net: Number((b.income - b.expense).toFixed(2)),
    }));

    res.json(series);
  })
);

router.get(
  "/categories",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const { start, end } = getPeriodRange("monthly");

    const txns = await prisma.transaction.findMany({
      where: { userId, type: "EXPENSE", date: { gte: start, lte: end } },
      include: { category: true },
    });

    const totals = new Map<string, { name: string; total: number }>();
    for (const t of txns) {
      const name = t.category?.name || "Uncategorized";
      const current = totals.get(name) || { name, total: 0 };
      current.total += Math.abs(Number(t.amountBase));
      totals.set(name, current);
    }

    const items = Array.from(totals.values())
      .map((item) => ({ name: item.name, value: Number(item.total.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);

    res.json(items);
  })
);

router.get(
  "/budgets",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const budgets = await prisma.budget.findMany({
      where: { userId },
      include: { category: true },
    });

    const data = await Promise.all(
      budgets.map(async (b) => {
        const { start, end } = getPeriodRange(b.period);
        const agg = await prisma.transaction.aggregate({
          where: {
            userId,
            type: "EXPENSE",
            ...(b.categoryId ? { categoryId: b.categoryId } : {}),
            date: { gte: start, lte: end },
          },
          _sum: { amountBase: true },
        });
        const spent = Number(agg._sum.amountBase || 0);
        const { amountBase: limit } = await convertToBase(userId, Number(b.amount), b.currency);
        return {
          name: b.category?.name || "Overall",
          period: b.period,
          spent: Number(spent.toFixed(2)),
          limit: Number(limit.toFixed(2)),
          burnPercent: limit > 0 ? Math.round((spent / limit) * 100) : 0,
        };
      })
    );

    res.json(data);
  })
);

export default router;
