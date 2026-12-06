import request from "supertest";
import path from "path";
import os from "os";
import fs from "fs";

jest.mock("../src/lib/prisma", () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createLocalPrisma } = require("../src/lib/localPrisma");
  return {
    prisma: createLocalPrisma({ seed: false }),
    initDatabase: jest.fn(async () => "local"),
  };
});

import app from "../src/app";
import { prisma } from "../src/lib/prisma";
import { createLocalPrisma } from "../src/lib/localPrisma";
import { suggestCategory } from "../src/services/categorize";
import { processDueRecurringRules } from "../src/services/recurring";

describe("Smart Expense API integration", () => {
  let token = "";

  beforeAll(() => {
    (prisma as unknown as { reset: () => void }).reset();
  });

  it("returns health status", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("blocks unauthenticated access to protected routes", async () => {
    const res = await request(app).get("/transactions");
    expect(res.status).toBe(401);
  });

  it("registers a user, seeds default categories, and logs in", async () => {
    const reg = await request(app)
      .post("/auth/register")
      .send({ email: "alex@example.com", password: "Password123", name: "Alex", currency: "INR" });

    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.email).toBe("alex@example.com");

    const login = await request(app)
      .post("/auth/login")
      .send({ email: "alex@example.com", password: "Password123" });

    expect(login.status).toBe(200);
    token = login.body.token;
    expect(token).toBeTruthy();
  });

  it("auto-categorizes transactions and converts multi-currency to base", async () => {
    expect(suggestCategory("Swiggy lunch")).toBe("Food");
    expect(suggestCategory("Uber Airport")).toBe("Transport");

    const today = new Date().toISOString().slice(0, 10);

    const txnRes = await request(app)
      .post("/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        amount: 10,
        currency: "USD",
        date: today,
        description: "Swiggy lunch order",
      });

    expect(txnRes.status).toBe(201);
    expect(txnRes.body.amountBase).toBe(835);
    expect(txnRes.body.category?.name).toBe("Food");

    await request(app)
      .post("/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        amount: 5000,
        currency: "INR",
        type: "INCOME",
        date: today,
        description: "Freelance consulting",
      });

    const summary = await request(app)
      .get("/reports/summary?period=monthly")
      .set("Authorization", `Bearer ${token}`);

    expect(summary.status).toBe(200);
    expect(summary.body.monthIncome).toBe(5000);
    expect(summary.body.monthSpend).toBe(835);
    expect(summary.body.net).toBe(4165);
  });

  it("imports CSV transactions and handles receipt OCR stub", async () => {
    const csvPath = path.join(os.tmpdir(), `test-import-${Date.now()}.csv`);
    fs.writeFileSync(
      csvPath,
      "date,description,amount,type,currency\n2026-12-01,Uber Ride,250,EXPENSE,INR\n"
    );

    const csvRes = await request(app)
      .post("/import/csv")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", csvPath);

    fs.unlinkSync(csvPath);
    expect(csvRes.status).toBe(200);
    expect(csvRes.body.imported).toBe(1);

    const imgPath = path.join(os.tmpdir(), `receipt-${Date.now()}.png`);
    fs.writeFileSync(imgPath, Buffer.from("fake-image-bytes"));

    const ocrRes = await request(app)
      .post("/import/ocr")
      .set("Authorization", `Bearer ${token}`)
      .attach("image", imgPath);

    fs.unlinkSync(imgPath);
    expect(ocrRes.status).toBe(200);
    expect(ocrRes.body.lines.length).toBeGreaterThan(0);
    expect(ocrRes.body.suggestedTransaction.amount).toBe(189);
  });

  it("creates budgets, runs recurring rules, and triggers >80% budget alert nudges", async () => {
    const today = new Date().toISOString().slice(0, 10);

    const budgetRes = await request(app)
      .post("/budgets")
      .set("Authorization", `Bearer ${token}`)
      .send({
        period: "monthly",
        amount: 1000,
        currency: "INR",
        startOn: today,
      });
    expect(budgetRes.status).toBe(201);

    const ruleRes = await request(app)
      .post("/recurring")
      .set("Authorization", `Bearer ${token}`)
      .send({
        pattern: "monthly:1",
        type: "EXPENSE",
        amount: 200,
        currency: "INR",
        description: "Music Streaming",
        nextRun: new Date(Date.now() - 60_000).toISOString(),
      });
    expect(ruleRes.status).toBe(201);

    const runResult = await processDueRecurringRules(new Date());
    expect(runResult.processed).toBe(1);
    expect(runResult.notificationsCreated).toBe(1);

    const notifs = await request(app)
      .get("/notifications")
      .set("Authorization", `Bearer ${token}`);
    expect(notifs.status).toBe(200);
    expect(notifs.body.length).toBe(1);
    expect(notifs.body[0].title).toContain("Budget alert");
  });

  it("seeds a realistic lived-in demo account with 6-month cashflow, categories, budgets, recurring rules, and alerts", async () => {
    const seededStore = createLocalPrisma({ seed: true });
    // Swap active mock delegate data by checking seeded store directly via login + reports
    const demoUser = await seededStore.user.findUnique({
      where: { email: "demo@smartexpense.app" },
    });
    expect(demoUser).toBeTruthy();
    expect(demoUser.name).toBe("Aarav Mehta");

    const categories = await seededStore.category.findMany({ where: { userId: demoUser.id } });
    expect(categories.length).toBe(10);

    const txns = await seededStore.transaction.findMany({ where: { userId: demoUser.id } });
    expect(txns.length).toBeGreaterThanOrEqual(40);

    const budgets = await seededStore.budget.findMany({ where: { userId: demoUser.id } });
    expect(budgets.length).toBe(4);

    const rules = await seededStore.recurringRule.findMany({ where: { userId: demoUser.id } });
    expect(rules.length).toBe(4);

    const notifications = await seededStore.notification.findMany({ where: { userId: demoUser.id } });
    expect(notifications.some((n: any) => !n.read && n.type === "BUDGET_EXCEEDED")).toBe(true);
    expect(notifications.some((n: any) => !n.read && n.type === "BUDGET_ALERT")).toBe(true);
  });

  it("returns cashflow, category breakdown, and budget burn reports", async () => {
    const [cashflow, categories, budgets] = await Promise.all([
      request(app).get("/reports/cashflow?months=6").set("Authorization", `Bearer ${token}`),
      request(app).get("/reports/categories").set("Authorization", `Bearer ${token}`),
      request(app).get("/reports/budgets").set("Authorization", `Bearer ${token}`),
    ]);

    expect(cashflow.status).toBe(200);
    expect(cashflow.body).toHaveLength(6);
    expect(categories.status).toBe(200);
    expect(categories.body.length).toBeGreaterThan(0);
    expect(budgets.status).toBe(200);
    expect(budgets.body[0].burnPercent).toBeGreaterThan(80);
  });

  it("imports the included sample-data CSVs and sample receipt PNG", async () => {
    const sampleDir = path.resolve(__dirname, "../../../sample-data");

    const stdRes = await request(app)
      .post("/import/csv")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", path.join(sampleDir, "transactions-standard.csv"));

    expect(stdRes.status).toBe(200);
    expect(stdRes.body.imported).toBe(8);

    const bankRes = await request(app)
      .post("/import/csv")
      .set("Authorization", `Bearer ${token}`)
      .field(
        "mapping",
        JSON.stringify({
          date: "Transaction Date",
          description: "Narration",
          amount: "Amount",
          type: "Dr/Cr",
          currency: "Currency",
        })
      )
      .attach("file", path.join(sampleDir, "bank-statement-export.csv"));

    expect(bankRes.status).toBe(200);
    expect(bankRes.body.imported).toBe(6);

    const ocrRes = await request(app)
      .post("/import/ocr")
      .set("Authorization", `Bearer ${token}`)
      .attach("image", path.join(sampleDir, "sample-receipt.png"));

    expect(ocrRes.status).toBe(200);
    expect(ocrRes.body.filename).toBe("sample-receipt.png");
  });
});
