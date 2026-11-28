"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CHAIN_ID,
  DEPLOYMENT,
  NETWORK_LABEL,
  STORAGE_KEYS,
  VERSION_LABEL,
  resolveContractAddress,
  txUrl,
} from "@/lib/config";
import {
  STATE_LABELS,
  buildTimeline,
  formatGen,
  formatTime,
  reasonLabel,
  shortAddress,
  shortId,
} from "@/lib/desk";
import { toLocalInput } from "@/lib/samples";
import { useDesk, type ConsoleTab } from "./desk-context";

const TABS: { id: ConsoleTab; label: string }[] = [
  { id: "new", label: "New task" },
  { id: "review", label: "Delivery & sign-off" },
  { id: "settle", label: "Settlement" },
];

export function Console() {
  const {
    account,
    busy,
    status,
    contractAddress,
    contractSource,
    saveContractAddress,
    task,
    credit,
    loadTask,
    runAction,
    readCredit,
    connect,
    consoleTab,
    setConsoleTab,
    draft,
    updateDraft,
    confirmation,
    resolveConfirmation,
    refreshHub,
    lastTx,
  } = useDesk();

  const [addressInput, setAddressInput] = useState(contractAddress);
  const [taskIdInput, setTaskIdInput] = useState("");
  const [delivery, setDelivery] = useState("");
  const [objection, setObjection] = useState("");
  const [recipient, setRecipient] = useState("");

  useEffect(() => {
    setAddressInput((current) => current || contractAddress);
  }, [contractAddress]);

  // The deadline is filled on the client after hydration.
  useEffect(() => {
    if (!draft.deadline) {
      updateDraft({ deadline: toLocalInput(new Date(Date.now() + 24 * 60 * 60 * 1000)) });
    }
  }, [draft.deadline, updateDraft]);

  useEffect(() => {
    if (task) setTaskIdInput(task.id);
  }, [task]);

  // A task identifier saved by a previous session is offered again on load.
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEYS.task);
    if (saved && !task) setTaskIdInput((current) => current || saved);
  }, [task]);

  const timeline = useMemo(() => buildTimeline(task), [task]);
  const [resolvedSource, setResolvedSource] = useState<string>(contractSource);

  useEffect(() => {
    setResolvedSource(
      resolveContractAddress(window.localStorage.getItem("signoffdesk.contract")).source
    );
  }, [contractSource, contractAddress]);

  return (
    <section className="sd-zone pt-0" id="console" aria-labelledby="console-title">
      <div className="sd-shell">
        <div className="sd-zone-head">
          <div>
            <p className="sd-kicker">Operator console · finalized execution</p>
            <h2 id="console-title">
              Run a task <span>end to end</span>
            </h2>
            <p>
              Every write estimates fees first, asks for an explicit confirmation, re-checks the
              account, chain and address, then waits for finality and reads the record back.
            </p>
          </div>
          <span className={`sd-chip${contractAddress ? "" : " is-warn"}`}>
            {contractAddress ? `Source · ${sourceLabel(contractSource)}` : "Address not set"}
          </span>
        </div>

        <div className="sd-console">
          <div className="sd-console-main">
            <div className="sd-tabs" role="tablist" aria-label="Console sections">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={consoleTab === item.id}
                  className={`sd-tab${consoleTab === item.id ? " is-active" : ""}`}
                  onClick={() => setConsoleTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {consoleTab === "new" ? (
              <div>
                <p className="sd-kicker">Fund a new acceptance task</p>
                <div className="sd-field">
                  <label htmlFor="worker">Worker wallet</label>
                  <input
                    id="worker"
                    value={draft.worker}
                    onChange={(event) => updateDraft({ worker: event.target.value })}
                    placeholder="0x… the wallet that will deliver"
                    autoComplete="off"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sd-field">
                    <label htmlFor="deposit">Escrow in test GEN</label>
                    <input
                      id="deposit"
                      value={draft.deposit}
                      onChange={(event) => updateDraft({ deposit: event.target.value })}
                      inputMode="decimal"
                    />
                    <span className="sd-field-hint">Between 0 and 1 test GEN.</span>
                  </div>
                  <div className="sd-field">
                    <label htmlFor="deadline">Delivery deadline</label>
                    <input
                      id="deadline"
                      type="datetime-local"
                      value={draft.deadline}
                      onChange={(event) => updateDraft({ deadline: event.target.value })}
                    />
                  </div>
                </div>
                <div className="sd-field">
                  <label htmlFor="criteria">Acceptance criteria · one per line</label>
                  <textarea
                    id="criteria"
                    value={draft.criteria}
                    onChange={(event) => updateDraft({ criteria: event.target.value })}
                    placeholder={"Names a measurable outcome\nNames an owner for that outcome"}
                  />
                  <span className="sd-field-hint">
                    Between one and eight lines. Failed, inconclusive or timed-out reviews refund the
                    buyer, and the challenge window lasts one hour.
                  </span>
                </div>
                <div className="sd-actions">
                  <button
                    className="sd-btn is-primary"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (!account) {
                        void connect();
                        return;
                      }
                      void runAction("create_task", {
                        worker: draft.worker,
                        criteria: draft.criteria,
                        deadline: draft.deadline,
                        deposit: draft.deposit,
                      });
                    }}
                  >
                    {account ? "Fund task" : "Connect wallet and fund"}
                  </button>
                  <button className="sd-btn" type="button" disabled={busy} onClick={() => void refreshHub()}>
                    Refresh hub
                  </button>
                </div>
              </div>
            ) : null}

            {consoleTab === "review" ? (
              <div>
                <p className="sd-kicker">Baseline, delivery and sign-off</p>
                <div className="sd-field">
                  <label htmlFor="task-id">Task identifier</label>
                  <input
                    id="task-id"
                    value={taskIdInput}
                    onChange={(event) => setTaskIdInput(event.target.value)}
                    placeholder="Paste a task identifier, then load it"
                    autoComplete="off"
                  />
                </div>
                <div className="sd-actions">
                  <button
                    className="sd-btn"
                    type="button"
                    disabled={busy}
                    onClick={() => void loadTask(taskIdInput)}
                  >
                    Load record
                  </button>
                  <button
                    className="sd-btn"
                    type="button"
                    disabled={busy || !task}
                    onClick={() => void runAction("accept_task", { taskId: taskIdInput })}
                  >
                    Accept terms
                  </button>
                  <button
                    className="sd-btn"
                    type="button"
                    disabled={busy || !task}
                    onClick={() => void runAction("assess", { taskId: taskIdInput })}
                  >
                    Request sign-off
                  </button>
                </div>

                <div className="sd-field mt-6">
                  <label htmlFor="delivery">Text deliverable</label>
                  <textarea
                    id="delivery"
                    value={delivery}
                    onChange={(event) => setDelivery(event.target.value)}
                    placeholder="The artifact exactly as agreed. It is stored once."
                  />
                </div>
                <div className="sd-actions">
                  <button
                    className="sd-btn is-primary"
                    type="button"
                    disabled={busy || !task}
                    onClick={() => void runAction("submit_delivery", { taskId: taskIdInput, delivery })}
                  >
                    Submit delivery
                  </button>
                </div>

                <div className="sd-field mt-6">
                  <label htmlFor="objection">Challenge explanation</label>
                  <textarea
                    id="objection"
                    value={objection}
                    onChange={(event) => setObjection(event.target.value)}
                    placeholder="Why the ruling should be revisited"
                  />
                </div>
                <div className="sd-actions">
                  <button
                    className="sd-btn"
                    type="button"
                    disabled={busy || !task}
                    onClick={() => void runAction("challenge", { taskId: taskIdInput, objection })}
                  >
                    Challenge ruling
                  </button>
                  <button
                    className="sd-btn"
                    type="button"
                    disabled={busy || !task}
                    onClick={() => void runAction("resolve", { taskId: taskIdInput })}
                  >
                    Reopen review
                  </button>
                </div>
              </div>
            ) : null}

            {consoleTab === "settle" ? (
              <div>
                <p className="sd-kicker">Settlement and credit release</p>
                {!task ? (
                  <p className="sd-field-hint">
                    Load a record from the task hub or the delivery tab to settle it.
                  </p>
                ) : (
                  <ul className="sd-timeline mb-6">
                    {timeline.map((step) => (
                      <li key={step.key} className={step.done ? "is-done" : "is-pending"}>
                        <i />
                        <div>
                          <strong>{step.title}</strong>
                          <small>{step.detail}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="sd-actions">
                  <button
                    className="sd-btn is-primary"
                    type="button"
                    disabled={busy || !task}
                    onClick={() => void runAction("finalize", { taskId: taskIdInput })}
                  >
                    Settle task
                  </button>
                </div>

                <div className="sd-field mt-6">
                  <label htmlFor="recipient">Credit owner</label>
                  <input
                    id="recipient"
                    value={recipient}
                    onChange={(event) => setRecipient(event.target.value)}
                    placeholder={account ?? "0x… the wallet owed the credit"}
                    autoComplete="off"
                  />
                  <span className="sd-field-hint">
                    Fees are paid by the connected wallet. Credit goes only to its owner.
                  </span>
                </div>
                <div className="sd-actions">
                  <button
                    className="sd-btn is-primary"
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction("withdraw_for", { recipient: recipient || account || "" })
                    }
                  >
                    Release credit
                  </button>
                  <button
                    className="sd-btn"
                    type="button"
                    disabled={busy}
                    onClick={() => void readCredit(recipient || account || "")}
                  >
                    Read credit
                  </button>
                </div>
              </div>
            ) : null}

            <p className={`sd-status${status.tone === "error" ? " is-error" : status.tone === "quiet" ? " is-quiet" : ""}`}>
              {status.text}
            </p>

            {lastTx ? (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a
                  className="sd-btn"
                  href={txUrl(lastTx)}
                  target="_blank"
                  rel="noreferrer"
                >
                  View transaction
                </a>
                <span className="sd-chip is-quiet">Awaiting finality</span>
              </div>
            ) : null}
          </div>

          <aside className="sd-console-side">
            <p className="sd-kicker">Contract address</p>
            <div className="sd-field">
              <label htmlFor="contract-address">Deployed address</label>
              <input
                id="contract-address"
                value={addressInput}
                onChange={(event) => setAddressInput(event.target.value)}
                placeholder="0x… paste the current deployment"
                autoComplete="off"
              />
              <span className="sd-field-hint">
                Resolved in one place: environment, then the deployment record, then this browser.
                Record status: {DEPLOYMENT.status.replace(/_/g, " ").toLowerCase()}.
              </span>
            </div>
            <div className="sd-actions">
              <button
                className="sd-btn is-dark"
                type="button"
                disabled={busy}
                onClick={() => saveContractAddress(addressInput)}
              >
                Use this address
              </button>
            </div>

            <div className="sd-record sd-rise mt-6" key={task?.id ?? "empty"}>
              <dl>
        <div>
                  <dt>Network</dt>
                  <dd>
                    {NETWORK_LABEL} · chain {CHAIN_ID}
                  </dd>
                </div>
                <div>
                  <dt>Contract version</dt>
                  <dd>{VERSION_LABEL}</dd>
                </div>
                <div>
                  <dt>Loaded record</dt>
                  <dd>
                    {task ? (
                      <>
                        {STATE_LABELS[task.state]} · {shortId(task.id)}
                      </>
                    ) : (
                      "No task loaded"
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Escrow</dt>
                  <dd>{task ? `${formatGen(task.baseline.deposit_wei)} test GEN` : "—"}</dd>
                </div>
                <div>
                  <dt>Parties</dt>
                  <dd>
                    {task
                      ? `Buyer ${shortAddress(task.baseline.buyer)} · worker ${shortAddress(
                          task.baseline.worker
                        )}`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Assessment</dt>
                  <dd>
                    {task?.assessment
                      ? task.assessment.decision === "pass"
                        ? "All criteria met"
                        : task.assessment.decision === "fail"
                          ? "A criterion was unmet"
                          : "Inconclusive"
                      : "Not assessed yet"}
                  </dd>
                </div>
                <div>
                  <dt>Settlement</dt>
                  <dd>
                    {task?.settlement
                      ? `${reasonLabel(task.settlement.reason)} · ${formatTime(task.settlement.time)}`
                      : "Not settled"}
                  </dd>
                </div>
                <div>
                  <dt>Credit balance</dt>
                  <dd>{account ? `${formatGen(credit)} test GEN` : "Connect a wallet"}</dd>
                </div>
                <div>
                  <dt>Resolved from</dt>
                  <dd>{sourceLabel(resolvedSource)}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>

      {confirmation ? (
        <div className="sd-modal is-open" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="sd-modal-panel">
            <p className="sd-kicker">Confirm testnet transaction</p>
            <h3 id="confirm-title">{confirmation.title}</h3>
            <p className="sd-field-hint mb-5">{confirmation.note}</p>
            <dl className="sd-summary">
              {confirmation.rows.map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            <div className="sd-actions">
              <button
                className="sd-btn is-primary"
                type="button"
                onClick={() => resolveConfirmation(true)}
              >
                Confirm and sign
              </button>
              <button className="sd-btn" type="button" onClick={() => resolveConfirmation(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function sourceLabel(source: string): string {
  switch (source) {
    case "environment":
      return "environment variable";
    case "deployment-record":
      return "deployment record";
    case "browser":
      return "this browser";
    default:
      return "not set";
  }
}
