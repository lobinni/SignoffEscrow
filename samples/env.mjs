// Shared configuration for every live sample in this folder.
// Nothing here is hard-coded: the contract address always comes from the
// environment or from a deployment record produced by a real deployment.
import { readFile } from "node:fs/promises";
import { createClient, createAccount } from "genlayer-js";
import { studioDevnet } from "genlayer-js/chains";

export const EXPECTED_VERSION = "signoffdesk.v1.0.consensus-signoff";

/** Network the desk operates on; mirror of src/lib/config.ts. */
export const deskChain = {
  ...studioDevnet,
  id: 61997,
  name: "GenLayer Studio Next",
  rpcUrls: { default: { http: ["https://studio-next.genlayer.com/api"] } },
  nativeCurrency: { name: "GEN Token", symbol: "GEN", decimals: 18 },
  blockExplorers: {
    default: {
      name: "GenLayer Studio Next Explorer",
      url: "https://explorer-studio-next.genlayer.com",
    },
  },
};

const ACTIVE_RECORD = new URL("../deployments/studio-next.json", import.meta.url);

export function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing ${name}. Export it before running a live sample; samples never ship with preset credentials.`
    );
  }
  return value;
}

export function assertAddress(value) {
  if (typeof value !== "string" || !/^0x[0-9a-fA-F]{40}$/.test(value)) {
    throw new Error("Contract address is not a 0x hex address. Deploy first, then record the address.");
  }
  return value;
}

export async function loadDeployment() {
  return JSON.parse(await readFile(ACTIVE_RECORD, "utf8"));
}

export async function loadAddress() {
  if (process.env.CONTRACT_ADDRESS) return assertAddress(process.env.CONTRACT_ADDRESS.trim());
  const record = await loadDeployment();
  if (!record.address) {
    throw new Error(
      "No live address recorded. Deploy contracts/signoff_escrow.py and write the address into the active deployment record, or export CONTRACT_ADDRESS."
    );
  }
  return assertAddress(record.address);
}

export function readClient() {
  return createClient({ chain: deskChain });
}

export function writeClient(privateKeyEnv = "OPERATOR_PRIVATE_KEY") {
  const account = createAccount(required(privateKeyEnv));
  return { account, client: createClient({ chain: deskChain, account }) };
}

export async function readFinal(address, functionName, args = []) {
  const client = readClient();
  return client.readContract({
    address,
    functionName,
    args,
    transactionHashVariant: "latest-final",
  });
}

export async function assertVersion(address) {
  const version = await readFinal(address, "get_version", []);
  if (version !== EXPECTED_VERSION) {
    throw new Error(`Unexpected contract version "${version}"; expected ${EXPECTED_VERSION}.`);
  }
  return version;
}

export function explorerTxUrl(hash) {
  const base = deskChain.blockExplorers.default.url;
  return base ? `${base.replace(/\/$/, "")}/tx/${hash}` : hash;
}
