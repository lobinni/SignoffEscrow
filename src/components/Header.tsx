"use client";

import { CHAIN_ID, NETWORK_LABEL } from "@/lib/config";
import { useDesk } from "./desk-context";

const LINKS = [
  { href: "#hub", label: "Task hub" },
  { href: "#lifecycle", label: "Lifecycle" },
  { href: "#samples", label: "Samples" },
  { href: "#console", label: "Console" },
  { href: "#operations", label: "Operations" },
];

function Mark() {
  return (
    <svg viewBox="0 0 34 34" width="20" height="20" aria-hidden="true">
      <path d="M6 17.5 13 24.5 28 9.5" fill="none" stroke="currentColor" strokeWidth="3.4" />
    </svg>
  );
}

export function Header() {
  const { account, walletChoice, setWalletChoice, connect, busy, connected } = useDesk();

  return (
    <header className="sd-header">
      <div className="sd-shell">
        <div className="flex flex-wrap items-center justify-between gap-4 py-4">
          <a className="sd-brand" href="#top">
            <span className="sd-brand-mark">
              <Mark />
            </span>
            <span className="sd-brand-text">
              Signoff <em>Desk</em>
            </span>
          </a>

          <div className="flex flex-wrap items-center gap-3">
            <label className="sr-only" htmlFor="wallet-choice">
              Wallet provider
            </label>
            <select
              id="wallet-choice"
              className="sd-select"
              value={walletChoice}
              onChange={(event) => setWalletChoice(event.target.value as "okx" | "default")}
            >
              <option value="default">Browser wallet</option>
              <option value="okx">OKX wallet</option>
            </select>

            <button className="sd-account" type="button" onClick={() => void connect()} disabled={busy}>
              <span className="sd-account-dot" aria-hidden="true">
                <Mark />
              </span>
              <span>
                <strong>{connected && account ? short(account) : busy ? "Connecting" : "Connect wallet"}</strong>
                <small>{connected ? NETWORK_LABEL : `${NETWORK_LABEL} · ${CHAIN_ID}`}</small>
              </span>
            </button>
          </div>
        </div>

        <nav className="sd-nav" aria-label="Sections">
          {LINKS.map((link, index) => (
            <a key={link.href} href={link.href} className={index === 0 ? "is-active" : ""}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

function short(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
