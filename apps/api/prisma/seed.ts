import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_CATEGORIES,
  DEMO_USER_EMAIL,
  DEMO_USER_PASSWORD,
  buildSampleBudgets,
  buildSampleRecurringRules,
  buildSampleTransactions,
} from "../src/lib/sampleData";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_USER_PASSWORD, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    update: {},
    create: {
      email: DEMO_USER_EMAIL,
      password: passwordHash,
      name: "Aarav Mehta",
      currency: "INR",
    },
  });

  const catMap = new Map<string, string>();
  for (const cat of DEFAULT_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: {
        userId_name_type: { userId: user.id, name: cat.name, type: cat.type },
      },
      update: {},
      create: { ...cat, userId: user.id },
    });
    catMap.set(cat.name, saved.id);
  }

  const now = new Date();

  const existingTxns = await prisma.transaction.count({ where: { userId: user.id } });
  if (existingTxns === 0) {
    await prisma.transaction.createMany({
      data: buildSampleTransactions(now, "INR").map((t) => ({
        userId: user.id,
        type: t.type,
        amount: t.amount,
        currency: t.currency,
        amountBase: t.amountBase,
        description: t.description,
        categoryId: catMap.get(t.category) ?? null,
        date: t.date,
        source: t.source,
      })),
    });
  }

  const existingBudgets = await prisma.budget.count({ where: { userId: user.id } });
  if (existingBudgets === 0) {
    await prisma.budget.createMany({
      data: buildSampleBudgets(now).map((b) => ({
        userId: user.id,
        categoryId: catMap.get(b.category) ?? null,
        period: b.period,
        amount: b.amount,
        currency: b.currency,
        startOn: b.startOn,
      })),
    });
  }

  const existingRules = await prisma.recurringRule.count({ where: { userId: user.id } });
  if (existingRules === 0) {
    await prisma.recurringRule.createMany({
      data: buildSampleRecurringRules(now).map((r) => ({
        userId: user.id,
        pattern: r.pattern,
        type: r.type,
        amount: r.amount,
        currency: r.currency,
        categoryId: catMap.get(r.category) ?? null,
        description: r.description,
        nextRun: r.nextRun,
        active: r.active,
      })),
    });
  }

  console.log(`Seed completed for ${DEMO_USER_EMAIL} / ${DEMO_USER_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
