import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler, AppError, paramId } from "../lib/errors";
import { AuthedRequest } from "../middleware/auth";
import { evaluateBudgetNudges } from "../services/recurring";

const router = Router();

router.get(
  "/",
  asyncHandler(async (req: AuthedRequest, res) => {
    await evaluateBudgetNudges([req.user!.id]);
    const items = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    res.json(items);
  })
);

router.patch(
  "/:id/read",
  asyncHandler(async (req: AuthedRequest, res) => {
    const existing = await prisma.notification.findFirst({
      where: { id: paramId(req), userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, "Notification not found");

    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: { read: true },
    });
    res.json(updated);
  })
);

router.post(
  "/read-all",
  asyncHandler(async (req: AuthedRequest, res) => {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  })
);

export default router;
