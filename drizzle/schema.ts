import { date, int, mysqlEnum, mysqlTable, timestamp, text, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const sales = mysqlTable("sales", {
  id: int("id").autoincrement().primaryKey(),
  saleDate: date("saleDate", { mode: "string" }).notNull(),
  amountCents: int("amountCents").notNull(),
  customerName: varchar("customerName", { length: 160 }).notNull(),
  notes: text("notes"),
  paymentMethod: mysqlEnum("paymentMethod", ["pix", "debit", "credit", "cash"]).notNull(),
  status: mysqlEnum("status", ["pending", "confirmed"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Sale = typeof sales.$inferSelect;
export type InsertSale = typeof sales.$inferInsert;

export const monthClosures = mysqlTable("monthClosures", {
  id: int("id").autoincrement().primaryKey(),
  month: varchar("month", { length: 7 }).notNull().unique(),
  totalCents: int("totalCents").notNull(),
  saleCount: int("saleCount").notNull(),
  closedAt: timestamp("closedAt").defaultNow().notNull(),
});

export type MonthClosure = typeof monthClosures.$inferSelect;
export type InsertMonthClosure = typeof monthClosures.$inferInsert;
