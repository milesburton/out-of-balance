import type { Ledger } from "./ledger.ts";
import type { Pence } from "./money.ts";

/** What the cash centre says it sent: recorded outside the branch system. */
export type Manifest = readonly { readonly pouchId: string; readonly amount: Pence }[];

export type Finding = {
  readonly pouchId: string;
  readonly sent: Pence;
  readonly booked: Pence;
};

const bookedFor = (ledger: Ledger, pouchId: string): Pence =>
  ledger.reduce(
    (sum, e) => (e.kind === "delivery" && e.pouchId === pouchId ? sum + e.amount : sum),
    0
  );

export const reconcile = (ledger: Ledger, manifest: Manifest): readonly Finding[] =>
  manifest
    .map(({ pouchId, amount }) => ({ pouchId, sent: amount, booked: bookedFor(ledger, pouchId) }))
    .filter((f) => f.sent !== f.booked);
