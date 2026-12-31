import type { Ledger } from "./ledger.ts";
import { formatPounds, type Pence } from "./money.ts";

export type EvidenceId =
  | "branch-roll"
  | "central-record"
  | "delivery-slip"
  | "helpdesk-note"
  | "signed-log";

export type Evidence = {
  readonly id: EvidenceId;
  readonly title: string;
  readonly from: string;
  readonly lines: readonly string[];
};

/** How many documents a dispute may rely on. */
export const LIMIT = 2;

const booked = (ledger: Ledger, kind: "delivery" | "adjustment"): readonly Pence[] =>
  ledger.flatMap((e) => (e.kind === kind ? [e.amount] : []));

const deliveries = (ledger: Ledger, pouchId: string): readonly string[] =>
  booked(ledger, "delivery").map((amount) => `Delivery ${pouchId}: ${formatPounds(amount)}`);

const transfers = (ledger: Ledger): readonly string[] =>
  ledger.flatMap((e) => {
    if (e.kind === "transfer-in") return [`Transfer in, counter 2: ${formatPounds(e.amount)}`];
    return e.kind === "transfer-out" ? [`Transfer out, counter 1: ${formatPounds(e.amount)}`] : [];
  });

/** A transfer received with nothing given. */
const lopsided = (ledger: Ledger): boolean =>
  ledger.some((e) => e.kind === "transfer-in") && !ledger.some((e) => e.kind === "transfer-out");

/** Head office's copy shows its own changes as if the counter had made them. */
const central = (ledger: Ledger, pouchId: string): readonly string[] => [
  ...deliveries(ledger, pouchId),
  ...transfers(ledger),
  ...booked(ledger, "adjustment").map((a) => `Cash adjustment, counter 1: ${formatPounds(a)}`),
];

const signedLog = (ledger: Ledger): readonly string[] => [
  ...(lopsided(ledger) ? ["Transfer: only the receiving half was written"] : transfers(ledger)),
  ...booked(ledger, "delivery").map(() => "Delivery: entered at counter 1"),
  ...booked(ledger, "adjustment").map(
    (a) => `Adjustment ${formatPounds(a)}: entered remotely by head office`
  ),
];

export const evidenceFor = (
  ledger: Ledger,
  pouch: { readonly pouchId: string; readonly amount: Pence }
): readonly Evidence[] => [
  {
    id: "branch-roll",
    title: "Your receipt roll",
    from: "Printed by the counter system",
    lines: [...deliveries(ledger, pouch.pouchId), ...transfers(ledger)],
  },
  {
    id: "central-record",
    title: "Central record",
    from: "Head office copy of the same system",
    lines: central(ledger, pouch.pouchId),
  },
  {
    id: "delivery-slip",
    title: "Delivery slip",
    from: "Signed paper from the cash centre, packed in the pouch",
    lines: [`One pouch, ${pouch.pouchId}: ${formatPounds(pouch.amount)}`],
  },
  {
    id: "helpdesk-note",
    title: "Helpdesk call note",
    from: "Your phone call this evening",
    lines: ["“No other branch has reported this.”"],
  },
  {
    id: "signed-log",
    title: "Signed log",
    from: "Tamper-evident, readable at the branch",
    lines: signedLog(ledger),
  },
];

/**
 * A repeat is proved by an outside record plus the bookings. A remote change can only be proved by a
 * log that says who made it.
 */
export const proves = (cited: readonly EvidenceId[], ledger: Ledger): boolean => {
  const relied = cited.slice(0, LIMIT);
  if (ledger.some((e) => e.kind === "adjustment")) return relied.includes("signed-log");
  if (lopsided(ledger)) {
    const both = relied.includes("branch-roll") && relied.includes("central-record");
    return both || relied.includes("signed-log");
  }
  return (
    relied.includes("delivery-slip") &&
    (relied.includes("branch-roll") || relied.includes("central-record"))
  );
};
