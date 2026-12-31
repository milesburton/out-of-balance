import type { EvidenceId } from "./evidence.ts";
import {
  alterRemotely,
  bookDelivery,
  bookTransfer,
  type Day,
  newDay,
  openingLedger,
  type Safeguard,
} from "./incident.ts";
import { type Ledger, post } from "./ledger.ts";
import { BUDGET, cost } from "./safeguards.ts";

export type Phase = "serving" | "delivery" | "transfer" | "balancing" | "investigating" | "result";

export type Game = {
  readonly seed: number;
  readonly day: Day;
  readonly safeguards: ReadonlySet<Safeguard>;
  readonly phase: Phase;
  readonly served: number;
  readonly pressed: number;
  readonly ledger: Ledger;
  readonly disputed: boolean;
  readonly cited: readonly EvidenceId[];
  /** Whether the player took the delivery slip out of the pouch before clearing up. */
  readonly hasSlip: boolean;
};

export type Action =
  | { readonly type: "serve" }
  | { readonly type: "enter" }
  | { readonly type: "search" }
  | { readonly type: "transfer" }
  | { readonly type: "answer"; readonly dispute: boolean }
  | { readonly type: "submit"; readonly cited: readonly EvidenceId[] }
  /** Replay this day, or open the next one, keeping what was bought. */
  | { readonly type: "replay" | "next"; readonly safeguards: ReadonlySet<Safeguard> };

export const start = (seed: number, safeguards: ReadonlySet<Safeguard> = new Set()): Game => {
  const day = newDay(seed);
  const ledger = openingLedger(day);
  return {
    seed,
    day,
    safeguards,
    phase: "serving",
    served: 0,
    pressed: 0,
    ledger,
    disputed: false,
    cited: [],
    hasSlip: false,
  };
};

const serve = (game: Game): Game => {
  const amount = game.day.sales[game.served];
  if (game.phase !== "serving" || amount === undefined) return game;
  const served = game.served + 1;
  const phase = served === game.day.sales.length ? "delivery" : "serving";
  return { ...game, served, phase, ledger: post(game.ledger, { kind: "sale", amount }, false) };
};

const enter = (game: Game): Game => {
  if (game.phase !== "delivery") return game;
  const pressed = game.pressed + 1;
  const ledger = bookDelivery(game.ledger, game.safeguards);
  const phase = pressed < game.day.presses ? "delivery" : "transfer";
  return { ...game, pressed, phase, ledger };
};

const transfer = (game: Game): Game => {
  if (game.phase !== "transfer") return game;
  const moved = bookTransfer(game.ledger, game.day, game.safeguards);
  const ledger = alterRemotely(moved, game.day, game.safeguards);
  return { ...game, phase: "balancing", ledger };
};

const answer = (game: Game, dispute: boolean): Game => {
  if (game.phase !== "balancing") return game;
  return { ...game, phase: dispute ? "investigating" : "result", disputed: dispute };
};

const search = (game: Game): Game => {
  const onCounter = ["delivery", "transfer", "balancing"].includes(game.phase);
  return onCounter ? { ...game, hasSlip: true } : game;
};

/** A document that was never picked up or bought cannot be put forward. */
const submit = (game: Game, cited: readonly EvidenceId[]): Game => {
  if (game.phase !== "investigating") return game;
  const held = cited.filter((id) => holds(game, id));
  return { ...game, phase: "result", cited: held };
};

export const holds = (game: Game, id: EvidenceId): boolean => {
  if (id === "delivery-slip") return game.hasSlip;
  return id !== "signed-log" || game.safeguards.has("signed-log");
};

const restart = (game: Game, seed: number, safeguards: ReadonlySet<Safeguard>): Game =>
  cost(safeguards) > BUDGET ? game : start(seed, safeguards);

export const step = (game: Game, action: Action): Game => {
  switch (action.type) {
    case "serve":
      return serve(game);
    case "enter":
      return enter(game);
    case "search":
      return search(game);
    case "transfer":
      return transfer(game);
    case "answer":
      return answer(game, action.dispute);
    case "submit":
      return submit(game, action.cited);
    case "replay":
      return restart(game, game.seed, action.safeguards);
    case "next":
      return restart(game, game.seed + 1, action.safeguards);
  }
};
