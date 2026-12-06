import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, AppError, paramId } from "../lib/errors";
import { AuthedRequest } from "../middleware/auth";
import { processDueRecurringRules } from "../services/recurring";

const router = Router();

const ruleSchema = z.object({
  pattern: z.string().trim().min(1).max(64).default("monthly:1"),
  type: z.enum(["EXPENSE", "INCOME"]).default("EXPENSE"),
  amount: z.number().positive(),
  currency: z.string().trim().length(3).toUpperCase().default("INR"),
  categoryId: z.string().nullable().optional(),
  description: z.string().trim().max(255).optional(),
  nextRun: z.coerce.date(),
  active: z.boolean().default(true),
});

router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const rules = await prisma.recurringRule.findMany({
      where: { userId: req.user!.id },
      include: { category: true },
      orderBy: { nextRun: "asc" },
    });
    res.json(rules);
  })
);

router.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const body = ruleSchema.parse(req.body);
    if (body.categoryId) {
      const cat = await prisma.category.findFirst({ where: { id: body.categoryId, userId } });
      if (!cat) throw new AppError(400, "Invalid category");
    }

    const rule = await prisma.recurringRule.create({
      data: { ...body, categoryId: body.categoryId ?? null, userId },
      include: { category: true },
    });
    res.status(201).json(rule);
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const existing = await prisma.recurringRule.findFirst({ where: { id: paramId(req), userId } });
    if (!existing) throw new AppError(404, "Recurring rule not found");

    const body = ruleSchema.partial().parse(req.body);
    const updated = await prisma.recurringRule.update({
      where: { id: existing.id },
      data: body,
      include: { category: true },
    });
    res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const existing = await prisma.recurringRule.findFirst({
      where: { id: paramId(req), userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, "Recurring rule not found");

    await prisma.recurringRule.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  })
);

router.post(
  "/run-due",
  asyncHandler(async (_req: AuthedRequest, res) => {
    const result = await processDueRecurringRules(new Date());
    res.json(result);
  })
);

export default router;
