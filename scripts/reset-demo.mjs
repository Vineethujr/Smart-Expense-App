import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localDbPath = path.resolve(__dirname, "..", "apps", "api", ".local-db.json");

if (fs.existsSync(localDbPath)) {
  fs.unlinkSync(localDbPath);
  console.log(`Removed ${localDbPath}.`);
}
console.log("Demo data will regenerate automatically on next `npm start` with demo@smartexpense.app / DemoPass123!.");
