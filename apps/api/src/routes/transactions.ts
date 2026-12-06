import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, AppError, paramId } from "../lib/errors";
import { AuthedRequest } from "../middleware/auth";
import { convertToBase } from "../lib/currency";
import { resolveCategoryForUser } from "../services/categorize";

const router = Router();

const txnCreateSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().trim().min(3).max(3).toUpperCase().default("INR"),
  type: z.enum(["EXPENSE", "INCOME"]).optional(),
  date: z.coerce.date(),
  description: z.string().trim().max(255).optional(),
  categoryId: z.string().optional().nullable(),
  source: z.enum(["manual", "csv", "ocr"]).default("manual"),
});

const txnUpdateSchema = txnCreateSchema.partial();

router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const page = Math.max(1, Number(req.query.page || 1));
    const size = Math.min(100, Math.max(1, Number(req.query.size || 20)));
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : "";
    const type =
      req.query.type === "EXPENSE" || req.query.type === "INCOME" ? req.query.type : undefined;

    const where: Prisma.TransactionWhereInput = { userId };
    if (type) where.type = type;
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      where.description = { contains: search, mode: "insensitive" };
    }

    const [items, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * size,
        take: size,
        include: { category: true },
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({ items, total, page, size });
  })
);

router.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const body = txnCreateSchema.parse(req.body);

    let categoryId = body.categoryId || null;
    let resolvedType = body.type;

    if (categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: categoryId, userId },
      });
      if (!cat) throw new AppError(400, "Invalid category");
      if (!resolvedType) resolvedType = cat.type;
    } else if (body.description) {
      const suggested = await resolveCategoryForUser(userId, body.description, resolvedType);
      if (suggested) {
        categoryId = suggested.id;
        if (!resolvedType) resolvedType = suggested.type;
      }
    }

    const { amountBase } = await convertToBase(userId, body.amount, body.currency);

    const txn = await prisma.transaction.create({
      data: {
        userId,
        type: resolvedType || "EXPENSE",
        amount: body.amount,
        currency: body.currency,
        amountBase,
        description: body.description,
        categoryId,
        date: body.date,
        source: body.source,
      },
      include: { category: true },
    });

    res.status(201).json(txn);
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.user!.id;
    const existing = await prisma.transaction.findFirst({
      where: { id: paramId(req), userId },
    });
    if (!existing) throw new AppError(404, "Transaction not found");

    const body = txnUpdateSchema.parse(req.body);
    const nextAmount = body.amount ?? Number(existing.amount);
    const nextCurrency = body.currency ?? existing.currency;
    const { amountBase } = await convertToBase(userId, nextAmount, nextCurrency);

    if (body.categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: body.categoryId, userId },
      });
      if (!cat) throw new AppError(400, "Invalid category");
    }

    const updated = await prisma.transaction.update({
      where: { id: existing.id },
      data: {
        ...body,
        amount: nextAmount,
        currency: nextCurrency,
        amountBase,
      },
      include: { category: true },
    });

    res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const existing = await prisma.transaction.findFirst({
      where: { id: paramId(req), userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, "Transaction not found");

    await prisma.transaction.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  })
);

export default router;
