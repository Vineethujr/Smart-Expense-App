import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/auth";
import categoryRoutes from "./routes/categories";
import transactionRoutes from "./routes/transactions";
import budgetRoutes from "./routes/budgets";
import importRoutes from "./routes/import";
import reportRoutes from "./routes/reports";
import recurringRoutes from "./routes/recurring";
import notificationRoutes from "./routes/notifications";
import { apiLimiter, auth } from "./middleware/auth";
import { errorHandler } from "./lib/errors";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function isAllowedOrigin(origin: string): boolean {
  if (allowedOrigins.includes(origin)) return true;
  if (process.env.NODE_ENV !== "production") {
    return /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin);
  }
  return false;
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}
app.use(apiLimiter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/auth", authRoutes);
app.use("/categories", auth, categoryRoutes);
app.use("/transactions", auth, transactionRoutes);
app.use("/budgets", auth, budgetRoutes);
app.use("/import", auth, importRoutes);
app.use("/reports", auth, reportRoutes);
app.use("/recurring", auth, recurringRoutes);
app.use("/notifications", auth, notificationRoutes);

app.use(errorHandler);

export default app;
