import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, AppError } from "../lib/errors";
import { auth, authLimiter, AuthedRequest, signToken } from "../middleware/auth";
import { SUPPORTED_CURRENCIES } from "../lib/currency";
import { DEFAULT_CATEGORIES } from "../lib/sampleData";

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().trim().min(1).max(80).optional(),
  currency: z.string().length(3).toUpperCase().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new AppError(409, "Email already registered");
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        email: body.email,
        password: passwordHash,
        name: body.name,
        currency: body.currency && SUPPORTED_CURRENCIES.includes(body.currency) ? body.currency : "INR",
      },
    });

    await prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: user.id })),
      skipDuplicates: true,
    });

    const token = signToken({ id: user.id, email: user.email });
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, currency: user.currency },
    });
  })
);

router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !(await bcrypt.compare(body.password, user.password))) {
      throw new AppError(401, "Invalid email or password");
    }

    const token = signToken({ id: user.id, email: user.email });
    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name, currency: user.currency },
    });
  })
);

router.get(
  "/me",
  auth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, name: true, currency: true, createdAt: true },
    });
    if (!user) throw new AppError(404, "User not found");
    res.json(user);
  })
);

router.patch(
  "/preferences",
  auth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = z
      .object({
        name: z.string().trim().min(1).max(80).optional(),
        currency: z
          .string()
          .length(3)
          .toUpperCase()
          .refine((c) => SUPPORTED_CURRENCIES.includes(c), "Unsupported currency")
          .optional(),
      })
      .parse(req.body);

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: body,
      select: { id: true, email: true, name: true, currency: true },
    });
    res.json(updated);
  })
);

export default router;
