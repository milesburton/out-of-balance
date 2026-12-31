---
title: Architecture
description: How the engine is laid out.
---

`src/engine/` is pure: no DOM, no clock, no mutation. Randomness comes from a seed, so any incident
can be replayed exactly. Money is held in whole pence.

| Module | Job |
|---|---|
| `money.ts` | Pence and formatting |
| `rng.ts` | Seeded random numbers |
| `ledger.ts` | Entries and posting |
| `reconcile.ts` | Comparing bookings with an outside record |
| `evidence.ts` | The documents in a dispute and what they prove |
| `safeguards.ts` | What can be bought, at what cost |
| `incident.ts` | Running one scenario to an outcome |
| `game.ts` | The phases of a day, as a pure step function |
| `ui/view.ts` | Draws a game state as HTML |

The interface sits on top of the engine and holds no rules of its own.
