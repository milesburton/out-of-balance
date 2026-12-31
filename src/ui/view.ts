import { type Evidence, evidenceFor, LIMIT } from "../engine/evidence.ts";
import { type Game, holds } from "../engine/game.ts";
import { type Incident, type Outcome, POUCH, settle } from "../engine/incident.ts";
import type { Entry } from "../engine/ledger.ts";
import { formatPounds } from "../engine/money.ts";
import { BUDGET, cost, type Offer, OFFERS } from "../engine/safeguards.ts";

const button = (action: string, label: string): string =>
  `<button type="button" data-action="${action}">${label}</button>`;

const serving = (game: Game): string => `
  <h2>Customer ${game.served + 1} of ${game.day.sales.length}</h2>
  <p class="big">${formatPounds(game.day.sales[game.served] ?? 0)}</p>
  ${button("serve", "Take cash payment")}`;

const delivery = (): string => `
  <h2>Pouch delivery</h2>
  <p>${POUCH.pouchId}</p>
  <p class="big">${formatPounds(POUCH.amount)}</p>
  ${button("enter", "Enter")}`;

const transfer = (game: Game): string => `
  <h2>Move cash to counter 2</h2>
  <p>Counter 1 to counter 2</p>
  <p class="big">${formatPounds(game.day.transfer)}</p>
  ${button("transfer", "Transfer cash")}`;

const balancing = (game: Game): string => {
  const { recorded, inDrawer, shortfall } = settle(game.ledger, game.safeguards);
  const answers =
    shortfall === 0
      ? button("accept", "Close the day")
      : `${button("accept", "Accept and make it good")} ${button("dispute", "Dispute")}`;
  return `
  <h2>Close of day</h2>
  <dl>
    <dt>System says you hold</dt><dd>${formatPounds(recorded)}</dd>
    <dt>You count in the drawer</dt><dd>${formatPounds(inDrawer)}</dd>
    <dt>Short by</dt><dd class="short">${formatPounds(shortfall)}</dd>
  </dl>
  ${answers}`;
};

const exhibit = ({ id, title, from, lines }: Evidence): string => `
  <li>
    <label><input type="checkbox" name="evidence" value="${id}"> <strong>${title}</strong></label>
    <small>${from}</small>
    ${lines.map((line) => `<div>${line}</div>`).join("")}
  </li>`;

const investigating = (game: Game): string => `
  <h2>Build your case</h2>
  <p>Rely on up to ${LIMIT} documents to show what happened.</p>
  <ul class="evidence">${evidenceFor(game.ledger, POUCH)
    .filter(({ id }) => holds(game, id))
    .map(exhibit)
    .join("")}</ul>
  ${button("submit", "Submit the dispute")}`;

type Verdict = readonly [title: string, explanation: string];

const VERDICTS: Readonly<Record<Incident, Readonly<Record<Outcome, Verdict>>>> = {
  "one-sided-transfer": {
    prevented: [
      "The books balance",
      "Both halves of the transfer were written together. Nobody has anything to answer for.",
    ],
    detected: ["Short, but you can prove why", "The system's own check shows the error."],
    proved: [
      "Short, and you proved why",
      "Counter 2 received cash that counter 1 never gave. Every transfer needs two halves.",
    ],
    blamed: [
      "Short, and it looks like you",
      "The system says the branch holds that cash twice. Nothing you put forward shows that one half is missing.",
    ],
  },
  "duplicate-delivery": {
    prevented: [
      "The books balance",
      "The repeat presses were refused. Nobody has anything to answer for.",
    ],
    detected: [
      "Short, but you can prove why",
      "The cash centre's list shows one pouch. The system booked it more than once.",
    ],
    proved: [
      "Short, and you proved why",
      "The slip shows one pouch. The record shows it booked more than once. Note who had to do the work.",
    ],
    blamed: [
      "Short, and it looks like you",
      "Nothing you put forward from outside the system contradicts the figure, so the only visible explanation is the person at the counter.",
    ],
  },
  "remote-alteration": {
    prevented: [
      "The books balance",
      "Head office tried to change your figures. It needed a second approval and never got it.",
    ],
    detected: ["Short, but you can prove why", "The system's own check shows the error."],
    proved: [
      "Short, and you proved why",
      "The signed log shows the line was entered by head office, not at your counter.",
    ],
    blamed: [
      "Short, and it looks like you",
      "The central record says the line was entered at your counter. Your roll has no such line, but only the system's owner can see who typed it.",
    ],
  },
};

const choice = (game: Game, { id, label, cost: price, effect }: Offer): string => {
  const bought = game.safeguards.has(id);
  const unaffordable = !bought && cost(game.safeguards) + price > BUDGET;
  return `<label><input type="checkbox" name="safeguard" value="${id}"${bought ? " checked" : ""}${unaffordable ? " disabled" : ""}> ${label} <b>(${price})</b>${bought ? `<small>${effect[game.day.incident]}</small>` : ""}</label>`;
};

const binned = (game: Game): string =>
  game.hasSlip
    ? ""
    : "<p>The empty pouch went out with the rubbish, and the delivery slip with it.</p>";

const result = (game: Game): string => {
  const { outcome } = settle(game.ledger, game.safeguards, game.cited);
  const [title, explanation] = VERDICTS[game.day.incident][outcome];
  return `
  <h2>${title}</h2>
  <p>${explanation}</p>
  ${outcome === "blamed" && game.day.incident === "duplicate-delivery" ? binned(game) : ""}
  ${outcome === "prevented" ? "" : `<p>You chose to ${game.disputed ? "dispute it" : "accept it"}.</p>`}
  <fieldset><legend>Spend ${BUDGET} points. Next day, the fault may differ</legend>
    ${OFFERS.map((offer) => choice(game, offer)).join("")}
  </fieldset>
  ${button("replay", "Replay the day")} ${button("next", "Open the next day")}`;
};

export const screen = (game: Game): string => {
  if (game.phase === "serving") return serving(game);
  if (game.phase === "delivery") return delivery();
  if (game.phase === "transfer") return transfer(game);
  if (game.phase === "balancing") return balancing(game);
  return game.phase === "investigating" ? investigating(game) : result(game);
};

const NAMES: Readonly<Record<Entry["kind"], string>> = {
  opening: "opening",
  sale: "sale",
  delivery: "Delivery",
  adjustment: "adjustment",
  "transfer-in": "Transfer in, counter 2",
  "transfer-out": "Transfer out, counter 1",
};

const receiptFor = (entry: Entry): string => {
  const name = entry.kind === "delivery" ? `Delivery ${entry.pouchId}` : NAMES[entry.kind];
  return `<li class="${entry.kind}"><span>${name}</span><span>${formatPounds(entry.amount)}</span></li>`;
};

/** The paper roll: the evidence an attentive player can read. */
export const receipts = (game: Game): string =>
  game.ledger
    .filter((entry) => entry.kind !== "adjustment")
    .map(receiptFor)
    .join("");

/** What is on the counter where the delivery pouch was put down. */
export const pouchContents = (game: Game): string =>
  game.hasSlip
    ? `<span class="slip">CASH CENTRE<br>${POUCH.pouchId}<br>One pouch ${formatPounds(POUCH.amount)}<br>Kept</span>`
    : "<span class='empty'>Empty pouch</span>";

export const pouchOnCounter = (game: Game): boolean =>
  ["delivery", "transfer", "balancing"].includes(game.phase);
