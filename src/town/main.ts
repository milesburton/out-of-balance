import type { Safeguard } from "../engine/safeguards.ts";
import { closed, found, NAMES, runDay, type Town } from "../engine/town.ts";
import { ticker } from "./news.ts";
import type { TownScene } from "./scene.ts";
import { comparison, dossier, headline, policy, statusOf } from "./view.ts";
import "../ui/style.css";
import "./town.css";

const element = (id: string): HTMLElement => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node;
};

const parameter = Number(new URLSearchParams(location.search).get("seed") ?? 1);
const seed = Number.isFinite(parameter) ? parameter : 1;

const state: { town: Town; selected: number | undefined; compared: boolean } = {
  town: found(seed),
  selected: undefined,
  compared: false,
};
let scene: TownScene | undefined;

const markers = NAMES.map((name, index) => {
  const marker = document.createElement("button");
  marker.type = "button";
  marker.onclick = () => {
    state.selected = index;
    state.compared = false;
    render();
  };
  marker.textContent = name;
  return marker;
});
element("branches").append(...markers);

const render = (): void => {
  const { town, selected, compared } = state;
  element("headline").innerHTML = headline(town);
  element("policy").innerHTML = policy(town);
  element("dossier").innerHTML = compared
    ? comparison(town)
    : dossier(selected === undefined ? undefined : town.branches[selected]);
  town.branches.map((branch, i) =>
    markers[i]?.setAttribute("data-status", statusOf(branch, town.day))
  );
  element("ticker").innerHTML = ticker(town);
  scene?.refresh(town.branches.map(closed));
};

let pending: ReturnType<typeof setTimeout> | undefined;

/** Days pass one at a time, so closures and headlines can be watched arriving. */
const run = (days: number): void => {
  clearTimeout(pending);
  state.town = runDay(state.town);
  state.compared = false;
  render();
  scene?.playDay();
  const hurried = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (days > 1) pending = setTimeout(() => run(days - 1), hurried ? 0 : 900);
};

element("day").onclick = () => run(1);
element("week").onclick = () => run(7);
element("compare").onclick = () => {
  state.compared = true;
  render();
};
element("restart").onclick = () => {
  clearTimeout(pending);
  state.town = found(seed, state.town.safeguards);
  state.selected = undefined;
  state.compared = false;
  render();
};
element("policy").onchange = () => {
  clearTimeout(pending);
  const chosen = document.querySelectorAll<HTMLInputElement>("input[name=safeguard]:checked");
  state.town = found(seed, new Set(Array.from(chosen, (box) => box.value as Safeguard)));
  render();
};

const enter3d = async (): Promise<void> => {
  const { createTownScene } = await import("./scene.ts");
  document.body.classList.add("three");
  scene = createTownScene(element("stage"), markers);
  element("stage").dataset.ready = "true";
  render();
};

render();
if (new URLSearchParams(location.search).get("view") !== "flat") {
  enter3d().catch((error: unknown) => {
    document.body.classList.remove("three");
    element("branches").append(...markers);
    console.warn("3D view unavailable", error);
  });
}
