import { describe, expect, it } from "vitest";
import type { EvidenceId } from "../src/engine/evidence.ts";
import { type Game, start, step } from "../src/engine/game.ts";
import { newDay, type Safeguard, settle } from "../src/engine/incident.ts";
import { formatPounds, pounds } from "../src/engine/money.ts";

const playToBalance = (seed: number, ...safeguards: Safeguard[]): Game => {
  const served = Array.from({ length: 6 }).reduce<Game>(
    (game) => step(game, { type: "serve" }),
    start(seed, new Set(safeguards))
  );
  const delivered = Array.from({ length: served.day.presses }).reduce<Game>(
    (game) => step(game, { type: "enter" }),
    served
  );
  return step(delivered, { type: "transfer" });
};
const report = (seed: number, ...safeguards: Safeguard[]) =>
  settle(playToBalance(seed, ...safeguards).ledger, new Set(safeguards));
const seeds = Array.from({ length: 200 }, (_, i) => i).filter(
  (seed) => newDay(seed).incident === "duplicate-delivery"
);

describe("duplicate delivery", () => {
  it("replays identically from the same seed", () => {
    expect(playToBalance(7)).toEqual(playToBalance(7));
  });

  it("leaves the branch short by one pouch for every extra press", () => {
    const wrong = seeds.filter(
      (seed) => report(seed).shortfall !== pounds(8000) * (newDay(seed).presses - 1)
    );
    expect(wrong).toEqual([]);
  });

  it("covers two, three and four presses across seeds", () => {
    expect(new Set(seeds.map((seed) => newDay(seed).presses))).toEqual(new Set([2, 3, 4]));
  });

  it("blames the branch when there are no safeguards", () => {
    expect(report(1).outcome).toBe("blamed");
  });

  it("prevents the shortfall with an idempotency key", () => {
    expect(report(1, "idempotency-key")).toMatchObject({ outcome: "prevented", shortfall: 0 });
  });

  it("detects, but does not prevent, with manifest reconciliation", () => {
    const r = report(1, "manifest-reconciliation");
    expect(r.outcome).toBe("detected");
    expect(r.findings).toEqual([
      { pouchId: "POUCH-0001", sent: pounds(8000), booked: pounds(8000) * newDay(1).presses },
    ]);
  });

  it("formats money in pounds", () => {
    expect(formatPounds(pounds(24000))).toBe("£24,000.00");
  });
});

describe("building a case", () => {
  const { ledger } = playToBalance(1);
  const outcome = (...cited: EvidenceId[]) => settle(ledger, new Set(), cited).outcome;

  it("needs the slip from outside the system and a record of the bookings", () => {
    expect(outcome("delivery-slip", "branch-roll")).toBe("proved");
    expect(outcome("central-record", "delivery-slip")).toBe("proved");
  });

  it("fails on two copies of the system's own record", () => {
    expect(outcome("branch-roll", "central-record")).toBe("blamed");
    expect(outcome("delivery-slip", "helpdesk-note")).toBe("blamed");
  });

  it("relies on the first two documents only", () => {
    expect(outcome("helpdesk-note", "branch-roll", "delivery-slip")).toBe("blamed");
  });
});

describe("game steps", () => {
  it("ignores actions that do not belong to the phase", () => {
    const fresh = start(1);
    expect(step(fresh, { type: "enter" })).toBe(fresh);
    expect(step(fresh, { type: "answer", dispute: true })).toBe(fresh);
    const balancing = playToBalance(1);
    expect(step(balancing, { type: "serve" })).toBe(balancing);
  });

  it("records the answer and replays the same day with new safeguards", () => {
    const answered = step(playToBalance(1), { type: "answer", dispute: true });
    expect(answered).toMatchObject({ phase: "investigating", disputed: true });
    const again = step(answered, { type: "replay", safeguards: new Set(["idempotency-key"]) });
    expect(again).toMatchObject({ phase: "serving", served: 0, day: answered.day });
  });
});

describe("searching and spending", () => {
  it("drops a slip that was never picked up", () => {
    const disputing = step(playToBalance(1), { type: "answer", dispute: true });
    const done = step(disputing, { type: "submit", cited: ["delivery-slip", "branch-roll"] });
    expect(done.cited).toEqual(["branch-roll"]);
  });

  it("finds the slip only while the pouch is on the counter", () => {
    expect(step(start(1), { type: "search" }).hasSlip).toBe(false);
    expect(step(playToBalance(1), { type: "search" }).hasSlip).toBe(true);
  });

  it("refuses a replay that costs more than the budget", () => {
    const game = start(1);
    const safeguards = new Set<Safeguard>(["idempotency-key", "manifest-reconciliation"]);
    expect(step(game, { type: "replay", safeguards })).toBe(game);
  });
});

describe("remote alteration", () => {
  const seed = 2;
  const { adjustment } = newDay(seed);
  const close = (...safeguards: Safeguard[]) => playToBalance(seed, ...safeguards);

  it("is what day two holds, with a single press", () => {
    expect(newDay(seed)).toMatchObject({ incident: "remote-alteration", presses: 1 });
  });

  it("leaves the branch short by the adjustment, which only the system can trace", () => {
    const { ledger } = close();
    expect(settle(ledger, new Set()).shortfall).toBe(adjustment);
    const outcome = (...cited: EvidenceId[]) => settle(ledger, new Set(), cited).outcome;
    expect(outcome("delivery-slip", "branch-roll")).toBe("blamed");
    expect(outcome("central-record", "branch-roll")).toBe("blamed");
    expect(outcome("signed-log")).toBe("proved");
  });

  it("is prevented by two-person approval", () => {
    expect(report(seed, "two-person-approval")).toMatchObject({ outcome: "prevented" });
  });

  it("offers the signed log only to those who bought it", () => {
    const file = (game: Game) =>
      step(step(game, { type: "answer", dispute: true }), {
        type: "submit",
        cited: ["signed-log"],
      }).cited;
    expect(file(close())).toEqual([]);
    expect(file(close("signed-log"))).toEqual(["signed-log"]);
  });

  it("carries safeguards into the next day", () => {
    const safeguards = new Set<Safeguard>(["two-person-approval"]);
    expect(step(start(1), { type: "next", safeguards })).toMatchObject({ seed: 2, safeguards });
  });
});

describe("one-sided transfer", () => {
  const close = (...safeguards: Safeguard[]) => playToBalance(3, ...safeguards);
  const { transfer } = newDay(3);

  it("is what day three holds, and leaves the branch short by the transfer", () => {
    expect(newDay(3).incident).toBe("one-sided-transfer");
    expect(settle(close().ledger, new Set()).shortfall).toBe(transfer);
  });

  it("is proved by both booking records or the signed log, not the slip", () => {
    const outcome = (...cited: EvidenceId[]) => settle(close().ledger, new Set(), cited).outcome;
    expect(outcome("branch-roll", "central-record")).toBe("proved");
    expect(outcome("signed-log")).toBe("proved");
    expect(outcome("delivery-slip", "branch-roll")).toBe("blamed");
  });

  it("is prevented by writing both halves together", () => {
    expect(report(3, "atomic-transfer")).toMatchObject({ outcome: "prevented", shortfall: 0 });
  });
});
