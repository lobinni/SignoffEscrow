// Maps protocol and wallet error strings onto plain sentences so the console
// never shows raw identifiers or code-shaped text to an operator.
const MESSAGES: Record<string, string> = {
  unknown_task: "That task does not exist on this contract.",
  only_worker: "Only the named worker can do that.",
  only_buyer: "Only the buyer can do that.",
  not_accepting: "The offer for this task is closed.",
  terms_not_confirmed: "The baseline confirmation did not match the stored terms.",
  delivery_closed: "Delivery is closed for this task.",
  assessment_closed: "The assessment window has closed.",
  challenge_closed: "The challenge window has closed.",
  resolution_closed: "The resolution window has closed.",
  parties_only: "Only the buyer or the worker can do that.",
  not_finalizable: "Nothing can settle yet: a window is still open.",
  nothing_to_withdraw: "There is no credit to release for that wallet.",
  distinct_worker_required: "Choose a worker wallet different from yours.",
  one_to_eight_criteria_required: "Provide between one and eight acceptance criteria.",
  duplicate_criteria: "Acceptance criteria must be unique.",
  invalid_deadline: "The deadline must be between five minutes and thirty days away.",
  test_deposit_must_be_between_zero_and_one_GEN: "The deposit must be between 0 and 1 test GEN.",
  deposit_unit_mismatch: "The deposit amount does not match the transaction value.",
  nonce_reused: "That task identifier already exists.",
  invalid_text: "One of the texts is empty or longer than the contract allows.",
  malformed_verdict: "Validators could not agree on a verdict format. Request sign-off again.",
  consensus_disagreement: "Validators disagreed on the verdict. Request sign-off again.",
  wallet_must_be_hex_string: "Enter a wallet address as 0x followed by forty characters.",
  invalid_page: "The listing page size must be between one and fifty.",
  timestamp_unavailable: "The network did not provide a usable timestamp.",
  "Selected wallet is not available.": "The selected wallet is not available in this browser.",
  "Unknown wallet choice.": "Choose a supported wallet.",
};

export function humanizeError(message: string): string {
  if (!message) return "Something went wrong. Try again.";
  const trimmed = message.trim();

  for (const [code, friendly] of Object.entries(MESSAGES)) {
    if (trimmed.includes(code)) return friendly;
  }

  if (/different contract version/i.test(trimmed)) {
    return "That address runs a different contract version. Point the desk at the current deployment.";
  }
  if (/set a deployed contract address/i.test(trimmed)) {
    return "Set a deployed contract address before acting.";
  }
  if (/connect a wallet first/i.test(trimmed)) return "Connect a wallet first.";
  if (/switch the wallet/i.test(trimmed)) return "Switch the wallet to the desk network.";
  if (/account changed/i.test(trimmed)) return "The wallet account changed. Reconnect.";
  if (/cancelled before signing/i.test(trimmed)) return "Cancelled before signing.";
  if (/execution not verified/i.test(trimmed)) {
    return "Execution was not verified. Inspect the transaction before retrying.";
  }
  if (/user rejected/i.test(trimmed) || /rejected the request/i.test(trimmed)) {
    return "The wallet rejected the request.";
  }
  if (/fetch|network|failed to fetch|timeout/i.test(trimmed)) {
    return "The network could not be reached. Check the connection and try again.";
  }
  if (/no contract found/i.test(trimmed)) {
    return "No contract was found at that address.";
  }

  // Fall back to a short, readable sentence rather than a raw error blob.
  const first = trimmed.split(/[.;\n]/)[0].slice(0, 160);
  return first.charAt(0).toUpperCase() + first.slice(1);
}
