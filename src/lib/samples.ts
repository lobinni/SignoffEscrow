// Sample task briefs that are loaded into the create form. They are templates
// for a real funding call, never pre-filled on-chain records: the steward edits
// them, supplies the worker wallet and signs the transaction themselves.
import raw from "../../templates/task-samples.json";

export interface TaskSample {
  id: string;
  title: string;
  summary: string;
  depositGen: string;
  deadlineHours: number;
  criteria: string[];
}

/** Everything the New task form holds. */
export interface CreateDraft {
  worker: string;
  deposit: string;
  deadline: string;
  criteria: string;
}

const bundle = raw as { samples: TaskSample[] };

export const TASK_SAMPLES: TaskSample[] = bundle.samples;

export function getSample(id: string): TaskSample | undefined {
  return TASK_SAMPLES.find((sample) => sample.id === id);
}

export function draftFromSample(sample: TaskSample): CreateDraft {
  const when = new Date(Date.now() + sample.deadlineHours * 60 * 60 * 1000);
  return {
    worker: "",
    deposit: sample.depositGen,
    deadline: toLocalInput(when),
    criteria: sample.criteria.join("\n"),
  };
}

/** datetime-local value in the browser's own time zone. */
export function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function emptyDraft(): CreateDraft {
  return {
    worker: "",
    deposit: "0.01",
    deadline: toLocalInput(new Date(Date.now() + 24 * 60 * 60 * 1000)),
    criteria: "",
  };
}
