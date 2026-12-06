import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, AppError, paramId } from "../lib/errors";
import { AuthedRequest } from "../middleware/auth";
import { convertToBase } from "../lib/currency";

const router = Router();

const budgetSchema = z.object({
  categoryId: z.string().nullable().optional(),
  period: z.enum(["monthly", "weekly"]),
  amount: z.number().positive(),
  currency: z.string().trim().length(3).toUpperCase().default("INR"),
  startOn: z.coerce.date(),
});

export function getPeriodRange(period: string, referenceDate = new Date()): { start: Date; end: Date } {
  if (period === "weekly") {
    const start = new Date(referenceDate);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1);
    start.setDate(diff);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const budgets = await prisma.budget.findMany({
      where: { userId },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    });

    const enriched = await Promise.all(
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
        const { amountBase: limitBase } = await convertToBase(userId, Number(b.amount), b.currency);
        const pct = limitBase > 0 ? Math.round((spent / limitBase) * 100) : 0;
        return {
          ...b,
          spentBase: Number(spent.toFixed(2)),
          limitBase,
          burnPercent: pct,
          overThreshold: pct >= 80,
        };
      })
    );

    res.json(enriched);
  })
);

router.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const body = budgetSchema.parse(req.body);
    if (body.categoryId) {
      const cat = await prisma.category.findFirst({ where: { id: body.categoryId, userId } });
      if (!cat) throw new AppError(400, "Invalid category");
    }

    const budget = await prisma.budget.create({
      data: {
        userId,
        categoryId: body.categoryId ?? null,
        period: body.period,
        amount: body.amount,
        currency: body.currency,
        startOn: body.startOn,
      },
      include: { category: true },
    });
    res.status(201).json(budget);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const existing = await prisma.budget.findFirst({
      where: { id: paramId(req), userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, "Budget not found");

    await prisma.budget.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  })
);

export default router;
