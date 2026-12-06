import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import {
  DEFAULT_CATEGORIES,
  DEMO_USER_EMAIL,
  DEMO_USER_PASSWORD,
  buildSampleBudgets,
  buildSampleRecurringRules,
  buildSampleTransactions,
} from "./sampleData";

interface StoreData {
  users: any[];
  categories: any[];
  transactions: any[];
  budgets: any[];
  recurringRules: any[];
  notifications: any[];
}

function createEmptyStore(): StoreData {
  return {
    users: [],
    categories: [],
    transactions: [],
    budgets: [],
    recurringRules: [],
    notifications: [],
  };
}

function matchesWhere(row: any, where: any = {}): boolean {
  for (const [k, v] of Object.entries(where)) {
    if (v === undefined) continue;
    if (k === "date" && typeof v === "object" && v !== null) {
      const d = new Date(row.date).getTime();
      const range = v as { gte?: Date; lte?: Date };
      if (range.gte && d < new Date(range.gte).getTime()) return false;
      if (range.lte && d > new Date(range.lte).getTime()) return false;
      continue;
    }
    if (k === "nextRun" && typeof v === "object" && v !== null) {
      const d = new Date(row.nextRun).getTime();
      const range = v as { lte?: Date };
      if (range.lte && d > new Date(range.lte).getTime()) return false;
      continue;
    }
    if (k === "createdAt" && typeof v === "object" && v !== null) {
      const d = new Date(row.createdAt).getTime();
      const range = v as { gte?: Date };
      if (range.gte && d < new Date(range.gte).getTime()) return false;
      continue;
    }
    if (k === "title" && typeof v === "object" && v !== null && "startsWith" in v) {
      if (!String(row.title).startsWith(String((v as any).startsWith))) return false;
      continue;
    }
    if (k === "description" && typeof v === "object" && v !== null && "contains" in v) {
      if (!String(row.description || "").toLowerCase().includes(String((v as any).contains).toLowerCase())) {
        return false;
      }
      continue;
    }
    if (k === "userId" && typeof v === "object" && v !== null && "in" in v) {
      if (!((v as any).in as string[]).includes(row.userId)) return false;
      continue;
    }
    if (row[k] !== v) return false;
  }
  return true;
}

function applySelect(row: any, select?: Record<string, boolean>) {
  if (!row || !select) return row;
  const out: Record<string, any> = {};
  for (const [k, enabled] of Object.entries(select)) {
    if (enabled) out[k] = row[k];
  }
  return out;
}

function seedDemoData(store: StoreData, nextId: (prefix: string) => string) {
  if (store.users.length > 0) return;

  const userId = "usr_demo_smartexpense";
  store.users.push({
    id: userId,
    email: DEMO_USER_EMAIL,
    password: bcrypt.hashSync(DEMO_USER_PASSWORD, 10),
    name: "Aarav Mehta",
    currency: "INR",
    createdAt: new Date().toISOString(),
  });

  const catIds = new Map<string, string>();
  for (const c of DEFAULT_CATEGORIES) {
    const id = nextId("cat");
    store.categories.push({ id, ...c, userId });
    catIds.set(c.name, id);
  }

  const now = new Date();
  for (const t of buildSampleTransactions(now, "INR")) {
    const iso = t.date.toISOString();
    store.transactions.push({
      id: nextId("txn"),
      userId,
      type: t.type,
      amount: t.amount,
      currency: t.currency,
      amountBase: t.amountBase,
      description: t.description,
      categoryId: catIds.get(t.category) ?? null,
      date: iso,
      source: t.source,
      recurringId: null,
      createdAt: iso,
    });
  }

  for (const b of buildSampleBudgets(now)) {
    const iso = b.startOn.toISOString();
    store.budgets.push({
      id: nextId("bdg"),
      userId,
      categoryId: catIds.get(b.category) ?? null,
      period: b.period,
      amount: b.amount,
      currency: b.currency,
      startOn: iso,
      createdAt: iso,
    });
  }

  for (const r of buildSampleRecurringRules(now)) {
    store.recurringRules.push({
      id: nextId("rec"),
      userId,
      pattern: r.pattern,
      type: r.type,
      amount: r.amount,
      currency: r.currency,
      categoryId: catIds.get(r.category) ?? null,
      description: r.description,
      nextRun: r.nextRun.toISOString(),
      active: r.active,
    });
  }

  store.notifications.push(
    {
      id: nextId("ntf"),
      userId,
      title: "Budget alert: Subscriptions at 117%",
      message: "You have spent 1751.50 INR of your 1500.00 INR monthly Subscriptions budget.",
      type: "BUDGET_EXCEEDED",
      read: false,
      createdAt: now.toISOString(),
    },
    {
      id: nextId("ntf"),
      userId,
      title: "Budget alert: Food at 85%",
      message: "You have spent 5120.00 INR of your 6000.00 INR monthly Food budget.",
      type: "BUDGET_ALERT",
      read: false,
      createdAt: now.toISOString(),
    },
    {
      id: nextId("ntf"),
      userId,
      title: "Monthly CSV statement synced",
      message: "Imported bank statement transactions and auto-categorized 100% of entries.",
      type: "INFO",
      read: true,
      createdAt: new Date(now.getTime() - 2 * 86_400_000).toISOString(),
    }
  );
}

export function createLocalPrisma(options: { persistFile?: string; seed?: boolean } = {}) {
  let store = createEmptyStore();
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${seq++}`;

  if (options.persistFile && fs.existsSync(options.persistFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(options.persistFile, "utf8"));
      store = { ...createEmptyStore(), ...raw };
    } catch {
      store = createEmptyStore();
    }
  }

  const persist = () => {
    if (!options.persistFile) return;
    fs.mkdirSync(path.dirname(options.persistFile), { recursive: true });
    fs.writeFileSync(options.persistFile, JSON.stringify(store, null, 2));
  };

  if (options.seed && store.users.length === 0) {
    seedDemoData(store, nextId);
    persist();
  }

  const attachCategory = (row: any) => ({
    ...row,
    category: store.categories.find((c) => c.id === row.categoryId) ?? null,
  });

  return {
    $connect: async () => undefined,
    $disconnect: async () => undefined,
    reset() {
      store = createEmptyStore();
      seq = 1;
      persist();
    },
    user: {
      findUnique: async ({ where, select }: any) => {
        const found =
          store.users.find((u) => (where.id ? u.id === where.id : u.email === where.email)) ?? null;
        return applySelect(found, select);
      },
      create: async ({ data }: any) => {
        const user = {
          id: nextId("usr"),
          createdAt: new Date().toISOString(),
          currency: "INR",
          ...data,
        };
        store.users.push(user);
        persist();
        return user;
      },
      update: async ({ where, data, select }: any) => {
        const idx = store.users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw { code: "P2025" };
        store.users[idx] = { ...store.users[idx], ...data };
        persist();
        return applySelect(store.users[idx], select);
      },
    },
    category: {
      findMany: async ({ where }: any = {}) =>
        store.categories.filter((c) => matchesWhere(c, where)),
      findFirst: async ({ where }: any) =>
        store.categories.find((c) => matchesWhere(c, where)) ?? null,
      create: async ({ data }: any) => {
        const cat = { id: nextId("cat"), ...data };
        store.categories.push(cat);
        persist();
        return cat;
      },
      createMany: async ({ data }: any) => {
        for (const item of data) {
          const dup = store.categories.find(
            (c) => c.userId === item.userId && c.name === item.name && c.type === item.type
          );
          if (!dup) store.categories.push({ id: nextId("cat"), ...item });
        }
        persist();
        return { count: data.length };
      },
      delete: async ({ where }: any) => {
        store.categories = store.categories.filter((c) => c.id !== where.id);
        persist();
        return { id: where.id };
      },
    },
    transaction: {
      findMany: async ({ where, skip = 0, take, include, select }: any = {}) => {
        let rows = store.transactions
          .filter((t) => matchesWhere(t, where))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if (typeof take === "number") rows = rows.slice(skip, skip + take);
        if (include?.category) rows = rows.map(attachCategory);
        if (select) rows = rows.map((r) => applySelect(r, select));
        return rows;
      },
      findFirst: async ({ where }: any) =>
        store.transactions.find((t) => matchesWhere(t, where)) ?? null,
      count: async ({ where }: any = {}) =>
        store.transactions.filter((t) => matchesWhere(t, where)).length,
      create: async ({ data, include }: any) => {
        const txn = {
          id: nextId("txn"),
          createdAt: new Date().toISOString(),
          type: "EXPENSE",
          source: "manual",
          ...data,
          date: data.date instanceof Date ? data.date.toISOString() : data.date,
        };
        store.transactions.push(txn);
        persist();
        return include?.category ? attachCategory(txn) : txn;
      },
      update: async ({ where, data, include }: any) => {
        const idx = store.transactions.findIndex((t) => t.id === where.id);
        if (idx === -1) throw { code: "P2025" };
        store.transactions[idx] = {
          ...store.transactions[idx],
          ...data,
          date:
            data.date instanceof Date
              ? data.date.toISOString()
              : data.date ?? store.transactions[idx].date,
        };
        persist();
        return include?.category ? attachCategory(store.transactions[idx]) : store.transactions[idx];
      },
      delete: async ({ where }: any) => {
        store.transactions = store.transactions.filter((t) => t.id !== where.id);
        persist();
        return { id: where.id };
      },
      aggregate: async ({ where }: any) => {
        const total = store.transactions
          .filter((t) => matchesWhere(t, where))
          .reduce((sum, t) => sum + Number(t.amountBase || 0), 0);
        return { _sum: { amountBase: total } };
      },
    },
    budget: {
      findMany: async ({ where, include }: any = {}) => {
        const rows = store.budgets.filter((b) => matchesWhere(b, where));
        return include?.category ? rows.map(attachCategory) : rows;
      },
      findFirst: async ({ where }: any) =>
        store.budgets.find((b) => matchesWhere(b, where)) ?? null,
      create: async ({ data, include }: any) => {
        const b = {
          id: nextId("bdg"),
          createdAt: new Date().toISOString(),
          ...data,
          startOn: data.startOn instanceof Date ? data.startOn.toISOString() : data.startOn,
        };
        store.budgets.push(b);
        persist();
        return include?.category ? attachCategory(b) : b;
      },
      delete: async ({ where }: any) => {
        store.budgets = store.budgets.filter((b) => b.id !== where.id);
        persist();
        return { id: where.id };
      },
    },
    recurringRule: {
      findMany: async ({ where, include }: any = {}) => {
        const rows = store.recurringRules.filter((r) => matchesWhere(r, where));
        return include?.category ? rows.map(attachCategory) : rows;
      },
      findFirst: async ({ where }: any) =>
        store.recurringRules.find((r) => matchesWhere(r, where)) ?? null,
      create: async ({ data, include }: any) => {
        const r = {
          id: nextId("rec"),
          active: true,
          ...data,
          nextRun: data.nextRun instanceof Date ? data.nextRun.toISOString() : data.nextRun,
        };
        store.recurringRules.push(r);
        persist();
        return include?.category ? attachCategory(r) : r;
      },
      update: async ({ where, data, include }: any) => {
        const idx = store.recurringRules.findIndex((r) => r.id === where.id);
        if (idx === -1) throw { code: "P2025" };
        store.recurringRules[idx] = {
          ...store.recurringRules[idx],
          ...data,
          nextRun:
            data.nextRun instanceof Date
              ? data.nextRun.toISOString()
              : data.nextRun ?? store.recurringRules[idx].nextRun,
        };
        persist();
        return include?.category
          ? attachCategory(store.recurringRules[idx])
          : store.recurringRules[idx];
      },
      delete: async ({ where }: any) => {
        store.recurringRules = store.recurringRules.filter((r) => r.id !== where.id);
        persist();
        return { id: where.id };
      },
    },
    notification: {
      findMany: async ({ where, take }: any = {}) => {
        const rows = store.notifications
          .filter((n) => matchesWhere(n, where))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return typeof take === "number" ? rows.slice(0, take) : rows;
      },
      findFirst: async ({ where }: any) =>
        store.notifications.find((n) => matchesWhere(n, where)) ?? null,
      create: async ({ data }: any) => {
        const n = {
          id: nextId("ntf"),
          read: false,
          createdAt: new Date().toISOString(),
          ...data,
        };
        store.notifications.push(n);
        persist();
        return n;
      },
      update: async ({ where, data }: any) => {
        const idx = store.notifications.findIndex((n) => n.id === where.id);
        if (idx === -1) throw { code: "P2025" };
        store.notifications[idx] = { ...store.notifications[idx], ...data };
        persist();
        return store.notifications[idx];
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        store.notifications = store.notifications.map((n) => {
          if (matchesWhere(n, where)) {
            count++;
            return { ...n, ...data };
          }
          return n;
        });
        persist();
        return { count };
      },
    },
  };
}
