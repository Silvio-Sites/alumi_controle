import { desc, eq, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { InsertSale, InsertUser, MonthClosure, Sale, monthClosures, sales, users } from "../drizzle/schema";
import { ENV } from './_core/env';

// The managed database closes a connection after about 340 seconds without
// traffic, and TCP keep-alive does not prevent it. Keep this pool when changing
// the file: it closes idle connections first, so a request after a quiet period
// does not pick up a connection the server already dropped.
const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createDb(uri: string) {
  const pool = mysql.createPool({
    uri,
    connectionLimit: 10,
    // mysql2 closes idle connections only when maxIdle is below connectionLimit.
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
  });

  // Retry a read once on another connection when its connection was lost.
  // Writes are not retried: a lost connection cannot tell whether they applied.
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function listSales(month?: string): Promise<Sale[]> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  const result = month
    ? await db.select().from(sales).where(like(sales.saleDate, `${month}%`)).orderBy(desc(sales.saleDate), desc(sales.id))
    : await db.select().from(sales).orderBy(desc(sales.saleDate), desc(sales.id));

  return result;
}

export async function getMonthClosure(month: string): Promise<MonthClosure | undefined> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.select().from(monthClosures).where(eq(monthClosures.month, month)).limit(1);
  return result[0];
}

export async function listMonthClosures(): Promise<MonthClosure[]> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.select().from(monthClosures).orderBy(desc(monthClosures.month));
}

async function ensureMonthIsOpen(month: string) {
  if (await getMonthClosure(month)) {
    throw new Error("Este mês já foi fechado. Escolha o mês atual para continuar a lançar vendas.");
  }
}

export async function createSale(input: InsertSale): Promise<Sale> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  await ensureMonthIsOpen(input.saleDate.slice(0, 7));
  const result = await db.insert(sales).values(input);
  const inserted = await db.select().from(sales).where(eq(sales.id, result[0].insertId)).limit(1);
  if (!inserted[0]) throw new Error("Sale was not created");
  return inserted[0];
}

export async function updateSale(id: number, input: Partial<InsertSale>): Promise<Sale> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  const existing = await db.select().from(sales).where(eq(sales.id, id)).limit(1);
  if (!existing[0]) throw new Error("Sale was not found");
  await ensureMonthIsOpen(existing[0].saleDate.slice(0, 7));
  if (input.saleDate) await ensureMonthIsOpen(input.saleDate.slice(0, 7));
  await db.update(sales).set(input).where(eq(sales.id, id));
  const updated = await db.select().from(sales).where(eq(sales.id, id)).limit(1);
  if (!updated[0]) throw new Error("Sale was not found");
  return updated[0];
}

export async function deleteSale(id: number): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  const existing = await db.select().from(sales).where(eq(sales.id, id)).limit(1);
  if (!existing[0]) return;
  await ensureMonthIsOpen(existing[0].saleDate.slice(0, 7));
  await db.delete(sales).where(eq(sales.id, id));
}

export async function closeMonth(month: string): Promise<MonthClosure> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const existing = await getMonthClosure(month);
  if (existing) return existing;
  const monthSales = await listSales(month);
  const totalCents = monthSales.reduce((sum, sale) => sum + sale.amountCents, 0);
  await db.insert(monthClosures).values({ month, totalCents, saleCount: monthSales.length });
  const created = await getMonthClosure(month);
  if (!created) throw new Error("O fechamento não foi guardado");
  return created;
}
