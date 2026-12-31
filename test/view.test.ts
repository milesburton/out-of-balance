import { describe, expect, it } from "vitest";
import { type Action, type Game, start, step } from "../src/engine/game.ts";
import { pouchContents, receipts, screen } from "../src/ui/view.ts";

const after = (actions: readonly Action[]): Game => actions.reduce(step, start(1));
const served = Array.from({ length: 6 }, (): Action => ({ type: "serve" }));
const entered: readonly Action[] = [
  ...Array.from({ length: 4 }, (): Action => ({ type: "enter" })),
  { type: "transfer" },
];

describe("counter view", () => {
  it("shows each phase in turn", () => {
    expect(screen(after([]))).toContain("Customer 1 of 6");
    expect(screen(after(served))).toContain("Pouch delivery");
    expect(screen(after([...served, ...entered]))).toContain("Short by");
    const disputing = after([...served, ...entered, { type: "answer", dispute: true }]);
    expect(screen(disputing)).toContain("Build your case");
    const done = step(disputing, { type: "submit", cited: ["central-record", "branch-roll"] });
    expect(screen(done)).toContain("it looks like you");
  });

  it("prints a receipt line for every booking, repeats included", () => {
    const game = after([...served, ...entered]);
    expect(receipts(game).match(/Delivery POUCH-0001/g)).toHaveLength(game.day.presses);
  });
});

describe("a balanced day", () => {
  it("offers no dispute when nothing is missing", () => {
    const safe = step(start(1), { type: "replay", safeguards: new Set(["idempotency-key"]) });
    const closed = [...served, ...entered].reduce(step, safe);
    expect(screen(closed)).toContain("Close the day");
    expect(screen(closed)).not.toContain("Dispute");
    expect(screen(step(closed, { type: "answer", dispute: false }))).not.toContain("You chose");
  });
});

describe("the pouch and the budget", () => {
  const short = [...served, ...entered];

  it("offers the slip only if the pouch was searched", () => {
    const missed = after([...short, { type: "answer", dispute: true }]);
    expect(screen(missed)).not.toContain("Delivery slip");
    const found = after([...short, { type: "search" }, { type: "answer", dispute: true }]);
    expect(screen(found)).toContain("Delivery slip");
    expect(pouchContents(found)).toContain("Kept");
  });

  it("says where the slip went when the player is blamed without it", () => {
    const blamed = after([...short, { type: "answer", dispute: false }]);
    expect(screen(blamed)).toContain("out with the rubbish");
  });

  it("disables what the remaining points cannot buy", () => {
    const bought = step(start(1), { type: "replay", safeguards: new Set(["idempotency-key"]) });
    const done = [...served, ...entered, { type: "answer", dispute: false } as const].reduce(
      step,
      bought
    );
    expect(screen(done)).toContain('value="signed-log" disabled');
    expect(screen(done)).toContain("Stopped the repeat presses");
  });
});

describe("a remote alteration day", () => {
  const day = (...safeguards: ("signed-log" | "two-person-approval")[]) =>
    [...served, { type: "enter" } as const, { type: "transfer" } as const].reduce(
      step,
      start(2, new Set(safeguards))
    );

  it("changes the central record but not the receipt roll", () => {
    const disputing = step(day(), { type: "answer", dispute: true });
    expect(screen(disputing)).toContain("Cash adjustment, counter 1");
    expect(receipts(disputing)).not.toContain("adjustment");
  });

  it("shows who entered the line when the log was bought", () => {
    const disputing = step(day("signed-log"), { type: "answer", dispute: true });
    expect(screen(disputing)).toContain("entered remotely by head office");
    const done = step(disputing, { type: "submit", cited: ["signed-log"] });
    expect(screen(done)).toContain("entered by head office");
  });

  it("explains the blame and the prevention", () => {
    expect(screen(step(day(), { type: "answer", dispute: false }))).toContain("who typed it");
    const safe = step(day("two-person-approval"), { type: "answer", dispute: false });
    expect(screen(safe)).toContain("second approval");
  });
});

describe("a transfer day", () => {
  const moved = [...served, { type: "enter" } as const].reduce(step, start(3));

  it("asks for the transfer, then shows only the receiving half", () => {
    expect(screen(moved)).toContain("Move cash to counter 2");
    const closed = step(moved, { type: "transfer" });
    expect(receipts(closed)).toContain("Transfer in");
    expect(receipts(closed)).not.toContain("Transfer out");
    expect(screen(step(closed, { type: "answer", dispute: false }))).toContain(
      "holds that cash twice"
    );
  });
});
