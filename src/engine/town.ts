import { type Action, type Game, start, step } from "./game.ts";
import { type Incident, type Outcome, settle } from "./incident.ts";
import type { Pence } from "./money.ts";
import { next } from "./rng.ts";
import type { Safeguard } from "./safeguards.ts";

/** Invented places. */
export const NAMES = [
  "Alder Cross",
  "Bramble Hill",
  "Cobbler's Row",
  "Dunmere",
  "Elm Quay",
  "Fallow Street",
  "Gorse Green",
  "Hollins End",
  "Ivy Bridge",
  "Jubilee Parade",
  "Kiln Lane",
  "Larkfield",
  "Moss Side Wharf",
  "Netherby",
  "Orchard Gate",
  "Pennyford",
] as const;

/** Chance that a branch meets a fault on any one day. */
const FAULT_RATE = 0.08;
/** Chance that a clerk kept the paperwork that could help them. */
const CAREFUL_RATE = 0.25;
/** A branch blamed this often is shut. */
export const STRIKES = 2;

export type Fault = {
  readonly day: number;
  readonly incident: Incident;
  readonly outcome: Outcome;
  readonly shortfall: Pence;
};

export type Branch = { readonly name: string; readonly faults: readonly Fault[] };

export type Town = {
  readonly seed: number;
  readonly day: number;
  readonly safeguards: ReadonlySet<Safeguard>;
  readonly branches: readonly Branch[];
};

export const found = (seed: number, safeguards: ReadonlySet<Safeguard> = new Set()): Town => ({
  seed,
  day: 0,
  safeguards,
  branches: NAMES.map((name) => ({ name, faults: [] })),
});

export const blamed = (branch: Branch): readonly Fault[] =>
  branch.faults.filter((f) => f.outcome === "blamed");

export const closed = (branch: Branch): boolean => blamed(branch).length >= STRIKES;

const paperwork = (incident: Incident): readonly Action[] => {
  const cited =
    incident === "duplicate-delivery"
      ? (["delivery-slip", "branch-roll"] as const)
      : (["branch-roll", "central-record"] as const);
  return [{ type: "search" }, { type: "answer", dispute: true }, { type: "submit", cited }];
};

const dispute = (game: Game, careful: boolean): Game => {
  const { incident } = game.day;
  if (game.safeguards.has("signed-log") && incident !== "duplicate-delivery") {
    const actions: readonly Action[] = [
      { type: "answer", dispute: true },
      { type: "submit", cited: ["signed-log"] },
    ];
    return actions.reduce(step, game);
  }
  return careful ? paperwork(incident).reduce(step, game) : game;
};

/** One branch plays a faulty day through the same rules as the counter game. */
const playFault = (seed: number, safeguards: ReadonlySet<Safeguard>, careful: boolean) => {
  const fresh = start(seed, safeguards);
  const trade: readonly Action[] = [
    ...fresh.day.sales.map((): Action => ({ type: "serve" })),
    ...Array.from({ length: fresh.day.presses }, (): Action => ({ type: "enter" })),
    { type: "transfer" },
  ];
  const done = dispute(trade.reduce(step, fresh), careful);
  const { outcome, shortfall } = settle(done.ledger, safeguards, done.cited);
  return { incident: done.day.incident, outcome, shortfall };
};

const trade = (town: Town, branch: Branch, index: number): Branch => {
  if (closed(branch)) return branch;
  const day = town.day + 1;
  const seed = town.seed * 100_000 + day * 100 + index;
  const [fault, after] = next(seed);
  if (fault >= FAULT_RATE) return branch;
  const [care] = next(after);
  const result = playFault(seed, town.safeguards, care < CAREFUL_RATE);
  return { ...branch, faults: [...branch.faults, { day, ...result }] };
};

export const runDay = (town: Town): Town => ({
  ...town,
  day: town.day + 1,
  branches: town.branches.map((branch, index) => trade(town, branch, index)),
});

export type Totals = {
  readonly blamedPeople: number;
  readonly closedBranches: number;
  readonly demanded: Pence;
  readonly prevented: number;
};

export const totals = ({ branches }: Town): Totals => ({
  blamedPeople: branches.filter((b) => blamed(b).length > 0).length,
  closedBranches: branches.filter(closed).length,
  demanded: branches.flatMap(blamed).reduce((sum, f) => sum + f.shortfall, 0),
  prevented: branches.flatMap((b) => b.faults).filter((f) => f.outcome === "prevented").length,
});

/** What the helpdesk never says: how many other branches met each fault. */
export const pattern = ({ branches }: Town): Readonly<Record<Incident, number>> => {
  const hit = (incident: Incident): number =>
    branches.filter((b) =>
      b.faults.some((f) => f.incident === incident && f.outcome !== "prevented")
    ).length;
  return {
    "duplicate-delivery": hit("duplicate-delivery"),
    "remote-alteration": hit("remote-alteration"),
    "one-sided-transfer": hit("one-sided-transfer"),
  };
};
