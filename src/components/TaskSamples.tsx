"use client";

import { TASK_SAMPLES } from "@/lib/samples";
import { useDesk } from "./desk-context";

export function TaskSamples() {
  const { loadSample, busy, account, draft } = useDesk();

  const openConsole = (id: string) => {
    loadSample(id);
    window.requestAnimationFrame(() => {
      document.getElementById("console")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <section className="sd-zone pt-0" id="samples" aria-labelledby="samples-title">
      <div className="sd-shell">
        <div className="sd-zone-head">
          <div>
            <p className="sd-kicker">Sample briefs · loaded into the form</p>
            <h2 id="samples-title">
              Load a <span>sample brief</span>
            </h2>
            <p>
              Each sample fills the create form with a deposit, a deadline and the acceptance
              criteria, then opens that tab. Nothing is sent until you review it, paste the worker
              wallet, connect the wallet and sign.
            </p>
          </div>
          <span className={`sd-chip${account ? "" : " is-warn"}`}>
            {account ? "Wallet connected" : "Connect to fund"}
          </span>
        </div>

        <div className="sd-grid sd-grid-4">
          {TASK_SAMPLES.map((sample, index) => (
            <article className="sd-card" key={sample.id}>
              <div className="flex items-center justify-between gap-3">
                <span className="sd-card-index">Sample {String(index + 1).padStart(2, "0")}</span>
                <span className="sd-chip is-quiet">{sample.depositGen} GEN</span>
              </div>
              <h3>{sample.title}</h3>
              <p>{sample.summary}</p>
              <ul className="sd-criteria">
                {sample.criteria.map((criterion) => (
                  <li key={criterion}>{criterion}</li>
                ))}
              </ul>
              <div className="sd-card-foot">
                <span className="sd-card-state">{sample.deadlineHours}h deadline</span>
                <button
                  className="sd-btn is-dark"
                  type="button"
                  disabled={busy}
                  onClick={() => openConsole(sample.id)}
                >
                  Load into form
                </button>
              </div>
            </article>
          ))}
        </div>

        <p className={`sd-status is-quiet mt-6`} role="status" aria-live="polite">
          {draft.criteria
            ? "A brief is loaded in the create form. Paste the worker wallet, then connect and fund."
            : "No brief loaded yet. Choose a sample, review it in the create form, then connect and fund."}
        </p>
      </div>
    </section>
  );
}
