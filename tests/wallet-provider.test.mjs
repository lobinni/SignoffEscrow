import test from "node:test";
import assert from "node:assert/strict";
import { selectWalletProvider } from "../src/lib/wallet-provider.ts";

const okx = { request: async () => ["0x1"] };
const injected = { request: async () => ["0x2"] };

test("the requested provider is selected", () => {
  assert.equal(selectWalletProvider({ okxwallet: okx, ethereum: injected }, "okx"), okx);
  assert.equal(selectWalletProvider({ okxwallet: okx, ethereum: injected }, "default"), injected);
});

test("the selected provider survives a competing global injection", () => {
  const window = { okxwallet: okx, ethereum: injected };
  const chosen = selectWalletProvider(window, "okx");
  window.ethereum = { request: async () => ["0x9"] };
  assert.equal(chosen, okx);
});

test("a missing or unusable provider fails closed", () => {
  assert.throws(() => selectWalletProvider({}, "okx"), /not available/);
  assert.throws(() => selectWalletProvider({ ethereum: {} }, "default"), /not available/);
  assert.throws(() => selectWalletProvider({ ethereum: injected }, "ledger"), /Unknown wallet/);
});
