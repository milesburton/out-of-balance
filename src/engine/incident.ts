import { type EvidenceId, proves } from "./evidence.ts";
import { type Entry, type Ledger, post, total } from "./ledger.ts";
import { type Pence, pounds } from "./money.ts";
import { type Finding, type Manifest, reconcile } from "./reconcile.ts";
import { intBetween } from "./rng.ts";
import type { Safeguard } from "./safeguards.ts";

export type { Safeguard };

/**
 * prevented: the books stay right. detected: the system shows its own error. proved: you showed it.
 * blamed: wrong, and it looks like you.
 */
export type Outcome = "prevented" | "detected" | "proved" | "blamed";

export type Incident = "duplicate-delivery" | "remote-alteration" | "one-sided-transfer";

export type Day = {
  readonly incident: Incident;
  /** What head office adds to the branch's figures on a remote alteration day. */
  readonly adjustment: Pence;
  readonly opening: Pence;
  /** Cash moved from counter 1 to counter 2 during the day. */
  readonly transfer: Pence;
  readonly sales: readonly Pence[];
  /** How many times Enter must be pressed before the live delivery screen finally closes. */
  readonly presses: number;
};

export type Report = {
  readonly ledger: Ledger;
  readonly recorded: Pence;
  readonly inDrawer: Pence;
  readonly shortfall: Pence;
  readonly findings: readonly Finding[];
  readonly outcome: Outcome;
};

export const POUCH = { pouchId: "POUCH-0001", amount: pounds(8000) };
const OPENING = pounds(5000);
const SALES = 6;

const INCIDENTS = ["duplicate-delivery", "remote-alteration", "one-sided-transfer"] as const;

/** The first three days show each fault once; after that the seed decides. */
const incidentFor = (seed: number): Incident =>
  INCIDENTS[seed >= 1 && seed <= 3 ? seed - 1 : intBetween(seed + 3000, 0, 2)[0]] ??
  "duplicate-delivery";

export const newDay = (seed: number): Day => {
  const [sales, afterSales] = Array.from({ length: SALES }).reduce<
    readonly [readonly Pence[], number]
  >(
    ([amounts, current]) => {
      const [amount, following] = intBetween(current, 100, 20_000);
      return [[...amounts, amount], following];
    },
    [[], seed]
  );
  const [repeats, afterRepeats] = intBetween(afterSales, 2, 4);
  const [pennies, afterPennies] = intBetween(afterRepeats, 50_000, 500_000);
  const [transfer] = intBetween(afterPennies, 10_000, 200_000);
  const incident = incidentFor(seed);
  const presses = incident === "duplicate-delivery" ? repeats : 1;
  return { incident, opening: OPENING, sales, presses, adjustment: pennies, transfer };
};

/** Posted when the day closes, unless a second person at head office has to approve it. */
export const alterRemotely = (
  ledger: Ledger,
  day: Day,
  safeguards: ReadonlySet<Safeguard>
): Ledger =>
  day.incident === "remote-alteration" && !safeguards.has("two-person-approval")
    ? post(ledger, { kind: "adjustment", amount: day.adjustment }, false)
    : ledger;

/** Both halves of a transfer. The fault loses the outgoing half unless they are written as one. */
export const bookTransfer = (
  ledger: Ledger,
  day: Day,
  safeguards: ReadonlySet<Safeguard>
): Ledger => {
  const received = post(ledger, { kind: "transfer-in", amount: day.transfer }, false);
  const lost = day.incident === "one-sided-transfer" && !safeguards.has("atomic-transfer");
  return lost ? received : post(received, { kind: "transfer-out", amount: -day.transfer }, false);
};

export const openingLedger = (day: Day): Ledger => [{ kind: "opening", amount: day.opening }];

export const bookDelivery = (ledger: Ledger, safeguards: ReadonlySet<Safeguard>): Ledger => {
  const delivery: Entry = { kind: "delivery", ...POUCH };
  return post(ledger, delivery, safeguards.has("idempotency-key"));
};

const outcomeOf = (
  shortfall: Pence,
  findings: readonly Finding[],
  cited: readonly EvidenceId[],
  ledger: Ledger
): Outcome => {
  if (shortfall === 0) return "prevented";
  if (findings.length > 0) return "detected";
  return proves(cited, ledger) ? "proved" : "blamed";
};

export const settle = (
  ledger: Ledger,
  safeguards: ReadonlySet<Safeguard>,
  cited: readonly EvidenceId[] = []
): Report => {
  const manifest: Manifest = [POUCH];
  const findings = safeguards.has("manifest-reconciliation") ? reconcile(ledger, manifest) : [];
  const recorded = total(ledger);
  const delivered = ledger.some((e) => e.kind === "delivery") ? POUCH.amount : 0;
  const held = ledger.filter((e) => e.kind === "opening" || e.kind === "sale");
  const inDrawer = total(held) + delivered;
  const shortfall = recorded - inDrawer;
  return {
    ledger,
    recorded,
    inDrawer,
    shortfall,
    findings,
    outcome: outcomeOf(shortfall, findings, cited, ledger),
  };
};
