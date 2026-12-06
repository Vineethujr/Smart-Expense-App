import path from "path";
import { PrismaClient } from "@prisma/client";
import { createLocalPrisma } from "./localPrisma";

declare global {
  // eslint-disable-next-line no-var
  var __prismaClient: PrismaClient | undefined;
}

let activeClient: any =
  globalThis.__prismaClient ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__prismaClient = activeClient;
}

export async function initDatabase(): Promise<"postgres" | "local"> {
  const localDbPath = path.resolve(process.cwd(), ".local-db.json");

  if (process.env.USE_LOCAL_DB === "true" || !process.env.DATABASE_URL) {
    activeClient = createLocalPrisma({ persistFile: localDbPath, seed: true });
    console.log(`[db] Using local persistent JSON store (${localDbPath})`);
    console.log("[db] Demo login: demo@smartexpense.app / DemoPass123!");
    return "local";
  }

  try {
    await Promise.race([
      activeClient.$connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("DB connect timeout")), 2500)),
    ]);
    console.log("[db] Connected to PostgreSQL");
    return "postgres";
  } catch (err) {
    if (process.env.REQUIRE_POSTGRES === "true") {
      throw err;
    }
    activeClient = createLocalPrisma({ persistFile: localDbPath, seed: true });
    console.warn(
      `[db] PostgreSQL unreachable (${(err as Error).message}); falling back to local persistent JSON store (${localDbPath})`
    );
    console.log("[db] Demo login: demo@smartexpense.app / DemoPass123!");
    return "local";
  }
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const value = activeClient[prop as keyof PrismaClient];
    return typeof value === "function" ? value.bind(activeClient) : value;
  },
});
