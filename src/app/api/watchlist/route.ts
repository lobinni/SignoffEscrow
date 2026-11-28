import { NextResponse } from "next/server";
import {
  addWatchlistEntry,
  listWatchlist,
  removeWatchlistEntry,
  isValidTaskId,
} from "@/lib/watchlist";
import { NETWORK_LABEL } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const entries = await listWatchlist();
    return NextResponse.json({ entries });
  } catch {
    return NextResponse.json({ entries: [], available: false }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: { taskId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A task identifier is required." }, { status: 400 });
  }
  const taskId = (body.taskId ?? "").trim();
  if (!isValidTaskId(taskId)) {
    return NextResponse.json(
      { error: "Enter a task identifier in the expected format." },
      { status: 400 }
    );
  }
  try {
    const entry = await addWatchlistEntry(taskId, NETWORK_LABEL.toLowerCase());
    return NextResponse.json({ entry });
  } catch {
    return NextResponse.json({ error: "The watch list is unavailable." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const taskId = url.searchParams.get("taskId") ?? "";
  if (!isValidTaskId(taskId)) {
    return NextResponse.json({ error: "Invalid task identifier." }, { status: 400 });
  }
  try {
    const removed = await removeWatchlistEntry(taskId);
    return NextResponse.json({ removed });
  } catch {
    return NextResponse.json({ error: "The watch list is unavailable." }, { status: 503 });
  }
}
