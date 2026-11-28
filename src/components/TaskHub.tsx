"use client";

import { useCallback, useEffect, useState } from "react";
import {
  HUB_FILTERS,
  STATE_LABELS,
  formatGen,
  formatTime,
  matchesFilter,
  shortAddress,
  shortId,
  type HubFilter,
  type TaskRecord,
} from "@/lib/desk";
import { useDesk } from "./desk-context";

interface WatchEntry {
  id: number;
  taskId: string;
  note: string | null;
}

const SETUP = [
  {
    index: "Step 01",
    chip: "Contract",
    title: "Deploy the source",
    body: "Submit the escrow contract to the target network with the official runner, then read the version marker back from finalized state.",
    meta: "Direct mode or Studio",
    foot: "Source in contracts/",
  },
  {
    index: "Step 02",
    chip: "Record",
    title: "Record the address",
    body: "Write the address, deployer and timestamps into a deployment record. The console, the samples and the verifier all resolve it from there.",
    meta: "One source of truth",
    foot: "Record in deployments/",
  },
  {
    index: "Step 03",
    chip: "Console",
    title: "Load a record",
    body: "Paste the address into the console, connect a wallet on the desk network, then fund a task or open an existing identifier.",
    meta: "Finalized state only",
    foot: "Ready to operate",
  },
];

export function TaskHub() {
  const { hub, refreshHub, loadTask, contractAddress, busy, opening } = useDesk();
  const [filter, setFilter] = useState<HubFilter>("all");
  const [watch, setWatch] = useState<WatchEntry[]>([]);
  const [watchInput, setWatchInput] = useState("");

  const loadWatch = useCallback(async () => {
    try {
      const response = await fetch("/api/watchlist", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { entries?: WatchEntry[] };
      setWatch(data.entries ?? []);
    } catch {
      /* the watch list is optional; the hub still reads from the chain */
    }
  }, []);

  useEffect(() => {
    void loadWatch();
    if (contractAddress) void refreshHub();
    // Refresh when the resolved contract address changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractAddress]);

  const visible = hub.tasks.filter((task) => matchesFilter(task, filter));

  const addWatch = async () => {
    const taskId = watchInput.trim();
    if (!taskId) return;
    const response = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId }),
    });
    if (response.ok) {
      setWatchInput("");
      await loadWatch();
    }
  };

  const removeWatch = async (taskId: string) => {
    await fetch(`/api/watchlist?taskId=${encodeURIComponent(taskId)}`, { method: "DELETE" });
    await loadWatch();
  };

  return (
    <section className="sd-zone" id="hub" aria-labelledby="hub-title">
      <div className="sd-shell">
        <div className="sd-zone-head">
          <div>
            <p className="sd-kicker">Task hub · finalized state only</p>
            <h2 id="hub-title">
              Every escrow, <span>one board</span>
            </h2>
            <p>
              Records are read straight from finalized execution. Nothing is cached, nothing is
              simulated, and a task only appears here once its funding transaction has been accepted.
            </p>
          </div>
          <button className="sd-btn" type="button" onClick={() => void refreshHub()} disabled={busy}>
            Refresh records
          </button>
        </div>

        <div className="sd-filters" role="tablist" aria-label="Filter tasks by state">
          {HUB_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`sd-filter${filter === item.id ? " is-active" : ""}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {hub.phase === "loading" ? <State text="Reading finalized records" /> : null}
        {hub.phase === "idle" ? (
          <div>
            <State text="Set a contract address in the console to read records" />
            <div className="sd-grid">
              {SETUP.map((step) => (
                <article className="sd-card" key={step.index}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="sd-card-index">{step.index}</span>
                    <span className="sd-chip is-quiet">{step.chip}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                  <div className="sd-card-meta">
                    <span className="sd-chip">{step.meta}</span>
                  </div>
                  <div className="sd-card-foot">
                    <span className="sd-card-state">{step.foot}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}
        {hub.phase === "empty" ? (
          <State text="No tasks have been funded on this deployment yet" />
        ) : null}
        {hub.phase === "error" ? <State text={hub.message} tone="error" /> : null}
        {hub.phase === "ready" && visible.length === 0 ? (
          <State text="No records match this view" />
        ) : null}

        {visible.length > 0 ? (
          <div className="sd-grid">
            {visible.map((record, index) => (
              <TaskCard
                key={record.id}
                record={record}
                index={index}
                onOpen={() => void loadTask(record.id)}
                busy={opening === record.id}
              />
            ))}
          </div>
        ) : null}

        <div className="mt-14 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <p className="sd-kicker">Watch list</p>
            <p className="max-w-[440px] text-[15px] leading-7 text-[var(--t-muted)]">
              Task identifiers you follow are stored server-side so they survive a new browser.
            </p>
            <div className="sd-field mt-4">
              <label htmlFor="watch-id">Task identifier</label>
              <input
                id="watch-id"
                value={watchInput}
                onChange={(event) => setWatchInput(event.target.value)}
                placeholder="Paste a task identifier to follow it"
                autoComplete="off"
              />
            </div>
            <div className="sd-actions">
              <button className="sd-btn" type="button" disabled={busy} onClick={() => void addWatch()}>
                Add to watch list
              </button>
              <button className="sd-btn" type="button" disabled={busy} onClick={() => void loadTask(watchInput)}>
                Open in console
              </button>
            </div>
          </div>

          <div className="sd-record">
            {watch.length === 0 ? (
              <p className="m-0 text-sm leading-7 text-[var(--t-muted)]">
                Nothing followed yet. Add a task identifier above and it will be kept with the network
                it belongs to.
              </p>
            ) : (
              <ul className="sd-timeline">
                {watch.map((entry) => (
                  <li key={entry.id} className="is-done">
                    <i />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <strong>{shortId(entry.taskId)}</strong>
                        <small>Saved for the desk network</small>
                      </div>
                      <div className="flex gap-2">
                        <button
                          className="sd-btn"
                          type="button"
                          onClick={() => void loadTask(entry.taskId)}
                          disabled={busy}
                        >
                          Open
                        </button>
                        <button
                          className="sd-btn"
                          type="button"
                          onClick={() => void removeWatch(entry.taskId)}
                          disabled={busy}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function State({ text, tone = "quiet" }: { text: string; tone?: "quiet" | "error" }) {
  return <p className={`list-state${tone === "error" ? " is-error" : ""}`}>{text}</p>;
}

function TaskCard({
  record,
  index,
  onOpen,
  busy,
}: {
  record: TaskRecord;
  index: number;
  onOpen: () => void;
  busy: boolean;
}) {
  const settled = record.state === "settled";
  return (
    <article className={`sd-card${settled ? " is-done" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="sd-card-index">Task {String(index + 1).padStart(2, "0")}</span>
        <span className="sd-chip">{STATE_LABELS[record.state]}</span>
      </div>
      <h3>{headline(record)}</h3>
      <p>
        {record.baseline.criteria.length} criteria · buyer {shortAddress(record.baseline.buyer)} ·
        worker {shortAddress(record.baseline.worker)}.
      </p>
      <div className="sd-card-meta">
        <span className="sd-chip is-quiet">{formatGen(record.baseline.deposit_wei)} test GEN</span>
        <span className="sd-chip is-quiet">Due {formatTime(record.baseline.deadline)}</span>
        <span className="sd-chip is-quiet">{shortId(record.id)}</span>
      </div>
      <div className="sd-card-foot">
        <span className="sd-card-state">
          {record.settlement ? "Settled" : record.assessment ? "Assessed" : "Escrow held"}
        </span>
        <button className="sd-btn is-dark" type="button" onClick={onOpen} disabled={busy}>
          {busy ? "Opening…" : "Open record"}
        </button>
      </div>
    </article>
  );
}

function headline(record: TaskRecord): string {
  switch (record.state) {
    case "offered":
      return "Terms awaiting a worker";
    case "working":
      return "Delivery in progress";
    case "submitted":
      return "Delivery awaiting review";
    case "reviewed":
      return "Sign-off under challenge window";
    case "disputed":
      return "Objection under review";
    case "resolved":
      return "Ruling ready to settle";
    default:
      return "Escrow settled";
  }
}
