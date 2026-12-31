import type { Pence } from "./money.ts";

export type Entry =
  /** An adjustment is entered from head office and never printed at the branch. */
  | {
      readonly kind: "opening" | "sale" | "adjustment" | "transfer-in" | "transfer-out";
      readonly amount: Pence;
    }
  | { readonly kind: "delivery"; readonly amount: Pence; readonly pouchId: string };

export type Ledger = readonly Entry[];

export const total = (ledger: Ledger): Pence => ledger.reduce((sum, e) => sum + e.amount, 0);

const hasPouch = (ledger: Ledger, pouchId: string): boolean =>
  ledger.some((e) => e.kind === "delivery" && e.pouchId === pouchId);

/** With idempotency on, a pouch already booked is refused and the ledger is returned unchanged. */
export const post = (ledger: Ledger, entry: Entry, idempotent: boolean): Ledger =>
  idempotent && entry.kind === "delivery" && hasPouch(ledger, entry.pouchId)
    ? ledger
    : [...ledger, entry];
