import { type EvidenceId, LIMIT } from "./engine/evidence.ts";
import { type Action, start, step } from "./engine/game.ts";
import type { Safeguard } from "./engine/incident.ts";
import { BUDGET, cost, OFFERS } from "./engine/safeguards.ts";
import { pouchContents, pouchOnCounter, receipts, screen } from "./ui/view.ts";
import type { Stage } from "./ui3d/stage.ts";
import "./ui/style.css";

const element = (id: string): HTMLElement => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found;
};

const checked = <T extends string>(name: string): readonly T[] =>
  Array.from(
    document.querySelectorAll<HTMLInputElement>(`input[name=${name}]:checked`),
    (input) => input.value as T
  );

const boxes = (name: string): readonly HTMLInputElement[] =>
  Array.from(document.querySelectorAll<HTMLInputElement>(`input[name=${name}]`));

/** Stops ticks beyond the evidence limit or the safeguard budget. */
const enforceLimits = (): void => {
  const full = checked("evidence").length >= LIMIT;
  const spent = cost(new Set(checked<Safeguard>("safeguard")));
  boxes("evidence").map((box) => Object.assign(box, { disabled: full && !box.checked }));
  boxes("safeguard").map((box) => {
    const price = OFFERS.find((offer) => offer.id === box.value)?.cost ?? 0;
    Object.assign(box, { disabled: !box.checked && spent + price > BUDGET });
  });
};

const actions: Readonly<Record<string, () => Action>> = {
  serve: () => ({ type: "serve" }),
  enter: () => ({ type: "enter" }),
  transfer: () => ({ type: "transfer" }),
  accept: () => ({ type: "answer", dispute: false }),
  dispute: () => ({ type: "answer", dispute: true }),
  submit: () => ({ type: "submit", cited: checked<EvidenceId>("evidence") }),
  replay: () => ({ type: "replay", safeguards: new Set(checked<Safeguard>("safeguard")) }),
  next: () => ({ type: "next", safeguards: new Set(checked<Safeguard>("safeguard")) }),
};

let stage: Stage | undefined;
let current: ReturnType<typeof start>;

/** Focus only the trading buttons, so a held Enter key cannot accept the debt. */
const focusTrading = (): void =>
  element("screen")
    .querySelector<HTMLElement>("[data-action=serve], [data-action=enter], [data-action=transfer]")
    ?.focus({ preventScroll: true });

const render = (game: ReturnType<typeof start>): void => {
  current = game;
  element("screen").innerHTML = screen(game);
  element("roll").innerHTML = receipts(game);
  element("roll").scrollTop = element("roll").scrollHeight;
  stage?.update(game);
  focusTrading();
  const pouch = element("pouch");
  pouch.hidden = !pouchOnCounter(game);
  pouch.innerHTML = pouchContents(game);
  pouch.onclick = () => render(step(game, { type: "search" }));
  element("screen").onchange = enforceLimits;
  element("screen").onclick = (event) => {
    const name = (event.target as HTMLElement).dataset.action;
    const action = name ? actions[name] : undefined;
    if (action) render(step(game, action()));
  };
};

const seed = Number(new URLSearchParams(location.search).get("seed") ?? 1);
render(start(Number.isFinite(seed) ? seed : 1));

/** The 3D counter is the default. ?view=flat, or a machine without WebGL, keeps the flat view. */
const enter3d = async (): Promise<void> => {
  const { createStage } = await import("./ui3d/stage.ts");
  // Show the stage first: it sizes itself from its container.
  document.body.classList.add("three");
  stage = createStage(element("stage"), {
    screen: element("screen"),
    roll: element("receipts"),
    pouch: element("pouch"),
  });
  stage.update(current);
  focusTrading();
};

if (new URLSearchParams(location.search).get("view") !== "flat") {
  enter3d().catch((error: unknown) => {
    document.body.classList.remove("three");
    console.warn("3D view unavailable", error);
  });
}
