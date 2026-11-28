const STAGES = [
  {
    index: "01",
    title: "Terms are funded",
    body: "The buyer locks a deposit of up to one test GEN and commits one to eight acceptance criteria, a named worker and a delivery deadline.",
    meta: ["Buyer action", "Deposit locked"],
  },
  {
    index: "02",
    title: "The worker confirms",
    body: "Before any text moves, the named worker confirms the stored baseline hash, binding both sides to the same criteria and deadline.",
    meta: ["Worker action", "One confirmation"],
  },
  {
    index: "03",
    title: "Delivery is frozen",
    body: "A single UTF-8 artifact is written once. It cannot be replaced, edited or re-uploaded after the deadline passes.",
    meta: ["Immutable", "Stored once"],
  },
  {
    index: "04",
    title: "Validators classify",
    body: "Every criterion is judged independently against the canonical context. Outside facts are never checked and links are not evidence.",
    meta: ["Consensus", "Criterion by criterion"],
  },
  {
    index: "05",
    title: "A window to object",
    body: "Either named party may challenge the ruling once inside the hour. An unresolved, inconclusive or failed review refunds the buyer.",
    meta: ["One hour", "One challenge"],
  },
  {
    index: "06",
    title: "Credit is released",
    body: "A passing verdict credits the worker after the window closes; every other outcome refunds the buyer. Credit pays only its owner.",
    meta: ["Settled once", "Owner only"],
  },
];

export function Lifecycle() {
  return (
    <section className="sd-zone" id="lifecycle" aria-labelledby="lifecycle-title">
      <div className="sd-shell">
        <div className="sd-zone-head">
          <div>
            <p className="sd-kicker">Lifecycle · six fixed stages</p>
            <h2 id="lifecycle-title">
              How a task <span>moves</span>
            </h2>
            <p>
              The record walks the same path every time. State transitions are guarded by caller,
              state and deadline, and settlement can happen exactly once.
            </p>
          </div>
          <a className="sd-btn" href="#console">
            Open the console
          </a>
        </div>

        <div className="sd-grid">
          {STAGES.map((stage) => (
            <article className="sd-card" key={stage.index}>
              <div className="flex items-center justify-between gap-3">
                <span className="sd-card-index">Stage {stage.index}</span>
                <span className="sd-chip is-quiet">{stage.meta[0]}</span>
              </div>
              <h3>{stage.title}</h3>
              <p>{stage.body}</p>
              <div className="sd-card-meta">
                <span className="sd-chip">{stage.meta[1]}</span>
              </div>
              <div className="sd-card-foot">
                <span className="sd-card-state">Contract enforced</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Operations() {
  return (
    <section className="sd-zone pt-0" id="operations" aria-labelledby="operations-title">
      <div className="sd-shell">
        <div className="sd-band">
          <div className="sd-band-inner">
            <p className="sd-kicker">Operations · no demo data</p>
            <h2 id="operations-title">Point the desk at your own deployment</h2>
            <p>
              The contract address is resolved in one place: an environment variable, the deployment
              record, or the value saved in this browser. Deploy, record the address, then run the
              live walkthrough — every claim is backed by a finalized receipt.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a className="sd-btn is-dark" href="#console">
                Set the address
              </a>
              <a className="sd-btn" href="#hub">
                Read the records
              </a>
            </div>
            <p className="mt-6 font-[family-name:var(--font-dm-mono)] text-[10px] uppercase tracking-[0.065em] text-[var(--t-muted)]">
              Deployment, live testing, contract and frontend guides ship in the repository docs
              folder, next to the samples and blank templates.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="sd-footer">
      <div className="sd-shell sd-footer-inner">
        <a className="sd-brand" href="#top">
          <span className="sd-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 34 34" width="18" height="18">
              <path d="M6 17.5 13 24.5 28 9.5" fill="none" stroke="currentColor" strokeWidth="3.4" />
            </svg>
          </span>
          <span className="sd-brand-text">
            Signoff <em>Desk</em>
          </span>
        </a>
        <p>
          Independent testnet escrow for text deliverables
          <br />
          Consensus sign-off · challenge window · owner-bound credit
        </p>
        <div className="sd-footer-side">
          <p>
            Documentation in the repository
            <br />
            Contract source, samples and templates included
          </p>
          <div className="sd-socials">
            <a
              href="https://github.com/lobinni/SignoffEscrow"
              target="_blank"
              rel="noreferrer"
              aria-label="Source repository on GitHub"
              title="GitHub"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
              </svg>
            </a>
            <a
              href="https://x.com/dendadamda"
              target="_blank"
              rel="noreferrer"
              aria-label="Profile on X"
              title="X"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
