import test from "node:test";
import assert from "node:assert/strict";
import { humanizeError } from "../src/lib/errors.ts";

test("protocol error codes become plain sentences", () => {
  assert.equal(humanizeError("only_worker"), "Only the named worker can do that.");
  assert.equal(humanizeError("parties_only"), "Only the buyer or the worker can do that.");
  assert.equal(humanizeError("deposit_unit_mismatch"), "The deposit amount does not match the transaction value.");
  assert.equal(humanizeError("nothing_to_withdraw"), "There is no credit to release for that wallet.");
});

test("wallet and session failures are explained", () => {
  assert.match(humanizeError("Connect a wallet first."), /Connect a wallet first/);
  assert.match(humanizeError("User rejected the request."), /rejected/i);
  assert.match(humanizeError("Failed to fetch"), /network/i);
});

test("unknown messages stay short and readable", () => {
  const message = humanizeError("something unexpected happened\nwith details");
  assert.ok(message.length <= 200);
  assert.equal(message.charAt(0), message.charAt(0).toUpperCase());
});
