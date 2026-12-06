import "dotenv/config";
import app from "./app";
import { initDatabase } from "./lib/prisma";
import { startRecurringWorker } from "./worker";

const PORT = Number(process.env.PORT || 3001);

async function bootstrap() {
  await initDatabase();

  app.listen(PORT, () => {
    console.log(`Smart Expense API listening on http://localhost:${PORT}`);
  });

  if (process.env.ENABLE_CRON !== "false") {
    startRecurringWorker();
  }
}

if (require.main === module) {
  bootstrap().catch((err) => {
    console.error("Failed to start API server:", err);
    process.exit(1);
  });
}

export default app;
