import type { CSSProperties } from "react";
import { CHAIN_ID, NETWORK_LABEL } from "@/lib/config";

const NODES = [
  {
    className: "node-a",
    left: "12%",
    top: "30%",
    size: 56,
    delay: "-0.8s",
    icon: "coin",
    title: "Buyer funds escrow",
    caption: "Step 01 · deposit locked",
  },
  {
    className: "node-b",
    left: "78%",
    top: "24%",
    size: 44,
    delay: "-2.1s",
    icon: "pen",
    title: "",
    caption: "",
  },
  {
    className: "node-c",
    left: "86%",
    top: "62%",
    size: 38,
    delay: "-3.4s",
    icon: "clock",
    title: "",
    caption: "",
  },
  {
    className: "node-d",
    left: "18%",
    top: "70%",
    size: 52,
    delay: "-1.4s",
    icon: "shield",
    title: "Validators classify",
    caption: "Step 04 · criterion by criterion",
  },
  {
    className: "node-e",
    left: "70%",
    top: "74%",
    size: 62,
    delay: "-4.1s",
    icon: "check",
    title: "Credit released",
    caption: "Step 06 · owner only",
    infoLeft: true,
  },
  {
    className: "node-f",
    left: "34%",
    top: "16%",
    size: 36,
    delay: "-5.9s",
    icon: "scale",
    title: "",
    caption: "",
  },
];

function Glyph({ name }: { name: string }) {
  const paths: Record<string, string> = {
    coin: "M8 15.5h8M10 12.5h4M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z",
    pen: "M5 19h3l9-9-3-3-9 9v3ZM14.5 6.5l3 3",
    clock: "M12 7v5.2l3.2 2M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z",
    shield: "M12 4.5 6.5 7v5c0 3.4 2.3 6.4 5.5 7.5 3.2-1.1 5.5-4.1 5.5-7.5V7L12 4.5Z",
    check: "M6.5 12.5 10.5 16.5 17.5 8",
    scale: "M12 5v14M6 9h12M8.5 9 6 14h5L8.5 9ZM15.5 9 13 14h5l-2.5-5Z",
  };
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none">
      <path
        d={paths[name] ?? paths.check}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Hero() {
  return (
    <section className="sd-hero" id="top" aria-labelledby="hero-title">
      <div className="sd-hero-art" aria-hidden="true" />
      <div className="sd-hero-veil" aria-hidden="true" />

      <div className="sd-network" aria-hidden="true">
        <svg viewBox="0 0 1200 700" preserveAspectRatio="none">
          <path d="M150 220 C 320 120, 470 300, 640 250 S 950 160, 1060 300" />
          <path d="M120 500 C 300 460, 420 560, 640 520 S 940 470, 1080 540" />
          <path d="M240 120 C 380 300, 560 380, 760 330 S 980 420, 1040 470" />
        </svg>
        {NODES.map((node) => (
          <div
            key={node.className}
            className="sd-node"
            style={
              {
                left: node.left,
                top: node.top,
                "--node-size": `${node.size}px`,
                "--node-delay": node.delay,
              } as CSSProperties
            }
          >
            <Glyph name={node.icon} />
            {node.title ? (
              <span className={`sd-node-info${node.infoLeft ? " info-left" : ""}`}>
                <strong>{node.title}</strong>
                <small>{node.caption}</small>
              </span>
            ) : null}
          </div>
        ))}
      </div>

      <div className="sd-hero-copy sd-rise">
        <p className="sd-kicker">{NETWORK_LABEL} · test GEN · text deliverables</p>
        <h1 id="hero-title">
          Agree once.
          <br />
          Deliver once.
          <br />
          <span>Sign off.</span>
        </h1>
        <p className="sd-hero-lede">
          A buyer funds an immutable text artifact, a named worker confirms the terms, and validators
          classify the delivery against every agreed criterion before any credit moves.
        </p>
        <div className="sd-proof">
          <span>
            <i /> One-hour challenge window
          </span>
          <span>
            <i /> One to eight criteria
          </span>
          <span>
            <i /> One test GEN escrow cap
          </span>
        </div>
      </div>

      <p className="sd-corner-meta">
        <span>GenVM 0.4</span>
        <span>{CHAIN_ID}</span>
        <span>Live network</span>
      </p>
    </section>
  );
}
