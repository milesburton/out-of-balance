import type { Incident, Outcome } from "../engine/incident.ts";
import { formatPounds } from "../engine/money.ts";
import { BUDGET, cost, OFFERS } from "../engine/safeguards.ts";
import { type Branch, closed, type Fault, pattern, totals, type Town } from "../engine/town.ts";

export type Status = "quiet" | "answered" | "blamed" | "closed";

export const statusOf = (branch: Branch, day: number): Status => {
  if (closed(branch)) return "closed";
  if (branch.faults.some((f) => f.outcome === "blamed")) return "blamed";
  const today = branch.faults.some((f) => f.day === day && f.outcome !== "prevented");
  return today ? "answered" : "quiet";
};

const FAULTS: Readonly<Record<Incident, string>> = {
  "duplicate-delivery": "a delivery booked more than once",
  "remote-alteration": "a change made by head office",
  "one-sided-transfer": "a transfer recorded on one side only",
};

const ENDINGS: Readonly<Record<Outcome, string>> = {
  prevented: "was stopped by a safeguard",
  detected: "was found by the system's own check",
  proved: "was proved by the clerk",
  blamed: "was blamed on the clerk",
};

const story = (fault: Fault): string => {
  const amount = fault.shortfall === 0 ? "" : ` (${formatPounds(fault.shortfall)})`;
  return `<li>Day ${fault.day}: ${FAULTS[fault.incident]}${amount} ${ENDINGS[fault.outcome]}.</li>`;
};

export const dossier = (branch: Branch | undefined): string => {
  if (!branch) return "<p>Select a branch to hear what happened there.</p>";
  const isolated = branch.faults.some((f) => f.outcome === "blamed")
    ? "<p><em>Helpdesk: “No other branch has reported this.”</em></p>"
    : "";
  const list = branch.faults.length
    ? `<ul>${branch.faults.map(story).join("")}</ul>`
    : "<p>No faults so far.</p>";
  return `<h2>${branch.name}${closed(branch) ? " (closed)" : ""}</h2>${list}${isolated}`;
};

export const headline = (town: Town): string => {
  const { blamedPeople, closedBranches, demanded, prevented } = totals(town);
  return `<b>Day ${town.day}</b> · ${blamedPeople} clerks blamed · ${closedBranches} branches closed · ${formatPounds(demanded)} demanded · ${prevented} faults stopped`;
};

export const comparison = (town: Town): string => {
  const counts = pattern(town);
  const rows = Object.entries(counts).map(
    ([incident, count]) => `<li>${count} branches: ${FAULTS[incident as Incident]}</li>`
  );
  return `<h2>Across all branches</h2><ul>${rows.join("")}</ul><p>Nobody at a counter could see this.</p>`;
};

/** Safeguards are fixed once the first day has run: you choose before you know the faults. */
export const policy = (town: Town): string => {
  const spent = cost(town.safeguards);
  const boxes = OFFERS.map(({ id, label, cost: price }) => {
    const bought = town.safeguards.has(id);
    const locked = town.day > 0 || (!bought && spent + price > BUDGET);
    return `<label><input type="checkbox" name="safeguard" value="${id}"${bought ? " checked" : ""}${locked ? " disabled" : ""}> ${label} <b>(${price})</b></label>`;
  });
  return `<legend>Network safeguards: ${BUDGET - spent} of ${BUDGET} points left</legend>${boxes.join("")}`;
};
