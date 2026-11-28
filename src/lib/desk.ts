// Presentation helpers for the desk: record typing, state labels, timeline and
// formatting. No raw JSON or source text is ever rendered to the screen.

export type TaskState =
  | "offered"
  | "working"
  | "submitted"
  | "reviewed"
  | "disputed"
  | "resolved"
  | "settled";

export interface TaskBaseline {
  buyer: string;
  worker: string;
  criteria: string[];
  deadline: number;
  deposit_wei: string;
  version: string;
}

export interface TaskAssessment {
  context_hash: string;
  criteria: string[];
  decision: "pass" | "fail" | "inconclusive";
}

export interface TaskSettlement {
  recipient: string;
  amount_wei: string;
  reason: string;
  time: number;
}

export interface TaskRecord {
  id: string;
  baseline: TaskBaseline;
  baseline_hash: string;
  state: TaskState;
  created_at: number;
  updated_at?: number;
  accepted_baseline_hash?: string;
  delivery?: string;
  delivery_hash?: string;
  assessment?: TaskAssessment;
  assessments?: TaskAssessment[];
  objection?: string;
  challenge_deadline?: number;
  assessment_deadline?: number;
  resolution_deadline?: number;
  settlement?: TaskSettlement;
  record_hash?: string;
}

export const STATE_LABELS: Record<TaskState, string> = {
  offered: "Offered",
  working: "In progress",
  submitted: "Delivered",
  reviewed: "Awaiting sign-off",
  disputed: "In dispute",
  resolved: "Ruled",
  settled: "Settled",
};

export const STATE_ORDER: TaskState[] = [
  "offered",
  "working",
  "submitted",
  "reviewed",
  "disputed",
  "resolved",
  "settled",
];

export type HubFilter = "all" | "open" | "review" | "closed";

export const HUB_FILTERS: { id: HubFilter; label: string }[] = [
  { id: "all", label: "All states" },
  { id: "open", label: "Open" },
  { id: "review", label: "In review" },
  { id: "closed", label: "Settled" },
];

export function matchesFilter(record: TaskRecord, filter: HubFilter): boolean {
  if (filter === "all") return true;
  if (filter === "open") return record.state === "offered" || record.state === "working";
  if (filter === "review") {
    return record.state === "submitted" || record.state === "reviewed" || record.state === "disputed" || record.state === "resolved";
  }
  return record.state === "settled";
}

export interface TimelineStep {
  key: string;
  title: string;
  detail: string;
  done: boolean;
}

const DECISION_LABELS: Record<string, string> = {
  pass: "all criteria met",
  fail: "at least one criterion unmet",
  inconclusive: "criteria could not be resolved",
};

export function buildTimeline(record: TaskRecord | null): TimelineStep[] {
  if (!record) {
    return [
      { key: "load", title: "Load a task", detail: "Finalized records only", done: false },
    ];
  }
  const hasAssessment = Boolean(record.assessment);
  return [
    {
      key: "offered",
      title: "Terms funded",
      detail: `${record.baseline.criteria.length} criteria, buyer ${shortAddress(record.baseline.buyer)}`,
      done: true,
    },
    {
      key: "working",
      title: "Baseline confirmed",
      detail: record.accepted_baseline_hash ? `Confirmed by ${shortAddress(record.baseline.worker)}` : "Waiting for the worker",
      done: Boolean(record.accepted_baseline_hash),
    },
    {
      key: "submitted",
      title: "Delivery submitted",
      detail: record.delivery ? "Immutable text artifact stored" : "Not delivered yet",
      done: Boolean(record.delivery),
    },
    {
      key: "reviewed",
      title: "Consensus sign-off",
      detail: hasAssessment
        ? `${DECISION_LABELS[record.assessment!.decision] ?? record.assessment!.decision}`
        : "Waiting for validators",
      done: hasAssessment,
    },
    {
      key: "challenge",
      title: "Challenge window",
      detail: record.challenge_deadline
        ? record.state === "settled" || (record.settlement?.time ?? 0) >= (record.challenge_deadline ?? 0)
          ? "Closed before settlement"
          : `Open until ${formatTime(record.challenge_deadline)}`
        : "Opens after assessment",
      done: record.state === "settled" || Boolean(record.settlement),
    },
    {
      key: "settled",
      title: record.settlement ? REASONS[record.settlement.reason] ?? "Settled" : "Settlement",
      detail: record.settlement
        ? `${formatGen(record.settlement.amount_wei)} to ${shortAddress(record.settlement.recipient)}`
        : "Funds still in escrow",
      done: record.state === "settled",
    },
  ];
}

const REASONS: Record<string, string> = {
  consensus_pass: "Paid to the worker",
  consensus_fail: "Refunded to the buyer",
  consensus_inconclusive: "Refunded to the buyer",
  delivery_timeout: "Refunded: delivery timeout",
  assessment_timeout: "Refunded: assessment timeout",
  dispute_timeout: "Refunded: dispute timeout",
};

export function reasonLabel(reason: string): string {
  return REASONS[reason] ?? reason.replace(/_/g, " ");
}

export function shortAddress(address: string): string {
  if (!address || address.length < 12) return address || "—";
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function shortId(id: string): string {
  if (!id) return "—";
  if (id.length <= 14) return id;
  return `${id.slice(0, 10)}…${id.slice(-4)}`;
}

export function formatGen(wei: string | bigint): string {
  try {
    const value = typeof wei === "bigint" ? wei : BigInt(wei || "0");
    const whole = value / 10n ** 18n;
    const frac = (value % 10n ** 18n).toString().padStart(18, "0").slice(0, 4);
    return `${whole}.${frac}`.replace(/\.?0+$/, "") || "0";
  } catch {
    return "0";
  }
}

export function formatTime(unix?: number): string {
  if (!unix) return "—";
  try {
    return new Date(unix * 1000).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export interface ActionCopy {
  title: string;
  label: string;
  note: string;
}

const ACTIONS: Record<string, ActionCopy> = {
  create_task: {
    title: "Fund a new task",
    label: "Fund task",
    note: "The deposit stays in escrow until the task settles.",
  },
  accept_task: {
    title: "Confirm the baseline",
    label: "Accept terms",
    note: "Confirms the agreed criteria, worker and deadline before delivery.",
  },
  submit_delivery: {
    title: "Submit the delivery",
    label: "Submit delivery",
    note: "The artifact is stored once and cannot be replaced.",
  },
  assess: {
    title: "Request consensus sign-off",
    label: "Request sign-off",
    note: "Validators classify the deliverable against every criterion.",
  },
  challenge: {
    title: "Challenge the ruling",
    label: "Challenge",
    note: "Either named party may challenge once inside the window.",
  },
  resolve: {
    title: "Reopen the review",
    label: "Resolve challenge",
    note: "The objection is added to the review context.",
  },
  finalize: {
    title: "Settle the task",
    label: "Settle task",
    note: "Credits the winner or refunds the buyer, exactly once.",
  },
  withdraw_for: {
    title: "Release the credit",
    label: "Release credit",
    note: "Fees are paid by the connected wallet; the credit goes to its owner.",
  },
};

export function actionCopy(functionName: string): ActionCopy {
  return (
    ACTIONS[functionName] ?? {
      title: functionName,
      label: functionName,
      note: "",
    }
  );
}

export function methodLabel(functionName: string): string {
  return actionCopy(functionName).title;
}
