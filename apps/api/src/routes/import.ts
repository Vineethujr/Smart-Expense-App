import { Router } from "express";
import multer from "multer";
import csv from "csv-parser";
import fs from "fs";
import os from "os";
import { CategoryType } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, AppError } from "../lib/errors";
import { AuthedRequest } from "../middleware/auth";
import { convertToBase } from "../lib/currency";
import { resolveCategoryForUser } from "../services/categorize";

const router = Router();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

interface CsvMapping {
  date?: string;
  description?: string;
  amount?: string;
  currency?: string;
  type?: string;
}

function parseCsvFile(filePath: string): Promise<Array<Record<string, string>>> {
  return new Promise((resolve, reject) => {
    const rows: Array<Record<string, string>> = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => rows.push(row))
      .on("end", () => resolve(rows))
      .on("error", (err) => reject(err));
  });
}

function safeUnlink(filePath?: string) {
  if (!filePath) return;
  fs.promises.unlink(filePath).catch(() => undefined);
}

router.post(
  "/csv",
  upload.single("file"),
  asyncHandler(async (req: AuthedRequest, res) => {
    if (!req.file) throw new AppError(400, "CSV file is required");
    const userId = req.user!.id;

    let mapping: CsvMapping = {};
    if (typeof req.body?.mapping === "string" && req.body.mapping.trim()) {
      try {
        mapping = JSON.parse(req.body.mapping) as CsvMapping;
      } catch {
        safeUnlink(req.file.path);
        throw new AppError(400, "Invalid mapping JSON");
      }
    }

    try {
      const rows = await parseCsvFile(req.file.path);
      let imported = 0;
      let skipped = 0;

      for (const row of rows) {
        const rawAmount = row[mapping.amount || ""] ?? row.amount ?? row.Amount ?? "";
        const parsedAmount = parseFloat(String(rawAmount).replace(/[^0-9.-]/g, ""));
        if (!Number.isFinite(parsedAmount) || parsedAmount === 0) {
          skipped++;
          continue;
        }

        const rawDate = row[mapping.date || ""] ?? row.date ?? row.Date ?? "";
        const parsedDate = rawDate ? new Date(rawDate) : new Date();
        if (Number.isNaN(parsedDate.getTime())) {
          skipped++;
          continue;
        }

        const rawType = String(row[mapping.type || ""] ?? row.type ?? row.Type ?? "").toUpperCase();
        let type: CategoryType = "EXPENSE";
        if (rawType === "INCOME" || rawType === "CREDIT") {
          type = "INCOME";
        } else if (rawType === "EXPENSE" || rawType === "DEBIT") {
          type = "EXPENSE";
        } else if (parsedAmount > 0 && rawType === "") {
          // Positive amounts without explicit type default to EXPENSE unless negative sign indicates debit
          type = "EXPENSE";
        }

        const absAmount = Math.abs(parsedAmount);
        const currency = String(row[mapping.currency || ""] ?? row.currency ?? row.Currency ?? "INR")
          .trim()
          .slice(0, 3)
          .toUpperCase() || "INR";
        const description = String(
          row[mapping.description || ""] ?? row.description ?? row.Description ?? row.Memo ?? ""
        ).trim();

        const [{ amountBase }, matchedCat] = await Promise.all([
          convertToBase(userId, absAmount, currency),
          description ? resolveCategoryForUser(userId, description, type) : Promise.resolve(null),
        ]);

        await prisma.transaction.create({
          data: {
            userId,
            type,
            amount: absAmount,
            currency,
            amountBase,
            description: description || "CSV import",
            categoryId: matchedCat?.id ?? null,
            date: parsedDate,
            source: "csv",
          },
        });
        imported++;
      }

      res.json({ imported, skipped, totalRows: rows.length });
    } finally {
      safeUnlink(req.file.path);
    }
  })
);

router.post(
  "/ocr",
  upload.single("image"),
  asyncHandler(async (req: AuthedRequest, res) => {
    if (!req.file) throw new AppError(400, "Receipt image is required");
    const filename = req.file.originalname || "receipt.jpg";
    safeUnlink(req.file.path);

    // OCR stub: swap with Tesseract / Cloud Vision / Document AI in production
    res.json({
      filename,
      lines: [
        "Cafe Latte - 180.00 INR",
        "GST (5%) - 9.00 INR",
        "Total - 189.00 INR",
      ],
      suggestedTransaction: {
        amount: 189,
        currency: "INR",
        description: "Cafe Latte Receipt",
        date: new Date().toISOString().slice(0, 10),
        source: "ocr",
        type: "EXPENSE",
      },
    });
  })
);

export default router;
