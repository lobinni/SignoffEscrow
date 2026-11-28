import { pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

/**
 * Operator watch list. Escrow state itself never lives here — it is read from
 * the contract, which is the single source of truth.
 */
export const watchlist = pgTable(
  "watchlist",
  {
    id: serial("id").primaryKey(),
    taskId: text("task_id").notNull(),
    network: text("network").notNull().default("studio-next"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("watchlist_task_id_idx").on(table.taskId)]
);
