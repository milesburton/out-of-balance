import { describe, expect, it } from "vitest";
import type { Safeguard } from "../src/engine/safeguards.ts";
import { closed, found, pattern, runDay, totals, type Town } from "../src/engine/town.ts";
import { news, ticker } from "../src/town/news.ts";
import { comparison, dossier, headline, policy, statusOf } from "../src/town/view.ts";

const after = (days: number, ...safeguards: Safeguard[]): Town =>
  Array.from({ length: days }).reduce<Town>((town) => runDay(town), found(1, new Set(safeguards)));

describe("the town", () => {
  it("replays identically", () => {
    expect(after(10)).toEqual(after(10));
  });

  it("blames clerks and closes branches without safeguards", () => {
    const { blamedPeople, closedBranches, demanded } = totals(after(21));
    expect(blamedPeople).toBeGreaterThan(5);
    expect(closedBranches).toBeGreaterThan(0);
    expect(demanded).toBeGreaterThan(0);
  });

  it("does less harm with safeguards, and stops some faults", () => {
    const guarded = totals(after(21, "idempotency-key"));
    expect(guarded.prevented).toBeGreaterThan(0);
    expect(guarded.demanded).toBeLessThan(totals(after(21)).demanded);
  });

  it("stops trading at a closed branch", () => {
    const early = after(30);
    const shut = early.branches.findIndex(closed);
    expect(runDay(early).branches[shut]).toEqual(early.branches[shut]);
  });

  it("shows each fault is shared, not isolated", () => {
    const counts = Object.values(pattern(after(21)));
    expect(counts.every((n) => n > 1)).toBe(true);
    expect(comparison(after(21))).toContain("Nobody at a counter");
  });

  it("tells a blamed branch it is the only one, and locks the policy once running", () => {
    const town = after(21);
    const branch = town.branches.find((b) => statusOf(b, town.day) === "closed");
    expect(dossier(branch)).toContain("No other branch");
    expect(dossier(undefined)).toContain("Select a branch");
    expect(headline(town)).toContain("Day 21");
    expect(policy(town)).toContain("disabled");
    expect(policy(found(1))).not.toContain("disabled");
    expect(statusOf(found(1).branches[0]!, 0)).toBe("quiet");
  });
});

describe("the local news", () => {
  it("is quiet before anything happens", () => {
    expect(ticker(found(1))).toContain("A quiet week");
  });

  it("reports demands and closures, newest first", () => {
    const all = news(after(30), 500);
    expect(all.some((i) => i.text.includes("told to repay"))).toBe(true);
    expect(all.some((i) => i.text.includes("shuts its doors"))).toBe(true);
    expect(all.map((i) => i.day)).toEqual(all.map((i) => i.day).toSorted((a, b) => b - a));
    expect(news(after(30))).toHaveLength(8);
  });

  it("reports faults that safeguards stopped", () => {
    expect(ticker(after(30, "idempotency-key"))).toContain("safeguard stops a fault");
  });
});
