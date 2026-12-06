import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, AppError, paramId } from "../lib/errors";
import { AuthedRequest } from "../middleware/auth";

const router = Router();

const categorySchema = z.object({
  name: z.string().trim().min(1).max(50),
  type: z.enum(["EXPENSE", "INCOME"]),
  icon: z.string().trim().max(30).optional(),
});

router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const categories = await prisma.category.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });
    res.json(categories);
  })
);

router.post(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = categorySchema.parse(req.body);
    const category = await prisma.category.create({
      data: { ...body, userId: req.user!.id },
    });
    res.status(201).json(category);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req: AuthedRequest, res) => {
    const existing = await prisma.category.findFirst({
      where: { id: paramId(req), userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, "Category not found");

    await prisma.category.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  })
);

export default router;
