import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { watchlist } from "@/db/schema";
import { TASK_ID_PATTERN } from "./config";

export interface WatchlistEntry {
  id: number;
  taskId: string;
  network: string;
  note: string | null;
  createdAt: string;
}

export const WATCHLIST_LIMIT = 50;

/** Throws when the deployment runs without DATABASE_URL. */
function requireDatabase() {
  if (!db) throw new Error("database_not_configured");
  return db;
}

export function isValidTaskId(value: string): boolean {
  return TASK_ID_PATTERN.test(value.trim());
}

export async function listWatchlist(): Promise<WatchlistEntry[]> {
  const rows = await requireDatabase()
    .select()
    .from(watchlist)
    .orderBy(desc(watchlist.createdAt))
    .limit(WATCHLIST_LIMIT);
  return rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
    network: row.network,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function addWatchlistEntry(
  taskId: string,
  network: string
): Promise<WatchlistEntry | null> {
  const id = taskId.trim();
  if (!isValidTaskId(id)) return null;
  const rows = await requireDatabase()
    .insert(watchlist)
    .values({ taskId: id, network })
    .onConflictDoNothing({ target: watchlist.taskId })
    .returning();
  if (rows.length > 0) {
    return {
      id: rows[0].id,
      taskId: rows[0].taskId,
      network: rows[0].network,
      note: rows[0].note,
      createdAt: rows[0].createdAt.toISOString(),
    };
  }
  const existing = await requireDatabase()
    .select()
    .from(watchlist)
    .where(eq(watchlist.taskId, id))
    .limit(1);
  return existing[0]
    ? {
        id: existing[0].id,
        taskId: existing[0].taskId,
        network: existing[0].network,
        note: existing[0].note,
        createdAt: existing[0].createdAt.toISOString(),
      }
    : null;
}

export async function removeWatchlistEntry(taskId: string): Promise<boolean> {
  const rows = await requireDatabase()
    .delete(watchlist)
    .where(eq(watchlist.taskId, taskId.trim()))
    .returning({ id: watchlist.id });
  return rows.length > 0;
}
