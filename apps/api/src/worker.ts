import cron, { ScheduledTask } from "node-cron";
import { processDueRecurringRules } from "./services/recurring";

export function startRecurringWorker(): ScheduledTask {
  return cron.schedule("0 6 * * *", async () => {
    try {
      const result = await processDueRecurringRules(new Date());
      console.log(
        `[worker] processed=${result.processed} notifications=${result.notificationsCreated}`
      );
    } catch (err) {
      console.error("[worker] failed to process recurring rules:", err);
    }
  });
}
