import { formatPounds } from "../engine/money.ts";
import { type Branch, blamed, STRIKES, type Town } from "../engine/town.ts";

export type Item = { readonly day: number; readonly text: string };

const stories = (branch: Branch): readonly Item[] => {
  const losses = blamed(branch);
  const demands = losses.map(({ day, shortfall }) => ({
    day,
    text: `${branch.name}: clerk told to repay ${formatPounds(shortfall)}`,
  }));
  const shut = losses[STRIKES - 1];
  const closures = shut ? [{ day: shut.day, text: `${branch.name} branch shuts its doors` }] : [];
  const answered = branch.faults.flatMap(({ day, outcome }) => {
    if (outcome === "blamed") return [];
    const how =
      outcome === "prevented" ? "safeguard stops a fault" : "clerk shows the system erred";
    return [{ day, text: `${branch.name}: ${how}` }];
  });
  return [...demands, ...closures, ...answered];
};

/** Newest first. Every branch is in the same paper, which no clerk in the story gets to read. */
export const news = (town: Town, limit = 8): readonly Item[] =>
  town.branches
    .flatMap(stories)
    .toSorted((a, b) => b.day - a.day)
    .slice(0, limit);

export const ticker = (town: Town): string => {
  const items = news(town);
  if (items.length === 0)
    return "<span>A quiet week. The new counter system is working well.</span>";
  return items.map(({ day, text }) => `<span><b>Day ${day}</b> ${text}</span>`).join("");
};
