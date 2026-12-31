import type { Incident } from "./incident.ts";

export type Safeguard =
  | "idempotency-key"
  | "manifest-reconciliation"
  | "atomic-transfer"
  | "signed-log"
  | "two-person-approval";

export type Offer = {
  readonly id: Safeguard;
  readonly label: string;
  readonly cost: number;
  /** What it did about each incident, told after the day. */
  readonly effect: Readonly<Record<Incident, string>>;
};

/** Priced so that one prevention, or two ways of answering, can be bought, never everything. */
export const BUDGET = 4;

export const OFFERS: readonly Offer[] = [
  {
    id: "idempotency-key",
    label: "Refuse to book the same pouch ID twice",
    cost: 3,
    effect: {
      "duplicate-delivery": "Stopped the repeat presses from booking anything.",
      "remote-alteration": "No help: nothing was booked twice.",
      "one-sided-transfer": "No help: nothing was booked twice.",
    },
  },
  {
    id: "manifest-reconciliation",
    label: "Check bookings against the cash centre's list",
    cost: 2,
    effect: {
      "duplicate-delivery": "Found the error afterwards. It did not prevent it.",
      "remote-alteration": "No help: the pouches matched.",
      "one-sided-transfer": "No help: the pouches matched.",
    },
  },
  {
    id: "atomic-transfer",
    label: "Write both halves of a transfer, or neither",
    cost: 3,
    effect: {
      "duplicate-delivery": "No help: a whole booking repeated.",
      "remote-alteration": "No help: no transfer went wrong.",
      "one-sided-transfer": "Both halves were written together.",
    },
  },
  {
    id: "signed-log",
    label: "Tamper-evident log the branch can read",
    cost: 2,
    effect: {
      "duplicate-delivery": "No help: it faithfully kept every repeat.",
      "remote-alteration": "Records who entered each line. You still have to put it forward.",
      "one-sided-transfer": "Shows only half was written. You still have to put it forward.",
    },
  },
  {
    id: "two-person-approval",
    label: "Two people approve any change from head office",
    cost: 3,
    effect: {
      "duplicate-delivery": "No help: nobody at head office changed anything.",
      "remote-alteration": "The second person refused the change.",
      "one-sided-transfer": "No help: nobody at head office changed anything.",
    },
  },
];

export const cost = (chosen: ReadonlySet<Safeguard>): number =>
  OFFERS.reduce((sum, offer) => (chosen.has(offer.id) ? sum + offer.cost : sum), 0);
