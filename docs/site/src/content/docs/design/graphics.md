---
title: Graphics
description: The visual direction, as real-world as possible.
---

The game should look as real as possible: a branch counter you could be standing at.

## Direction

- **3D counter in the browser** (Three.js, physically based materials), seen from the clerk's side:
  touchscreen terminal, receipt printer, cash drawer, pouches and customers' items.
- **The terminal screen is live.** It is real interface drawn on to the monitor, so it can be read,
  clicked and made to misbehave.
- **Paper evidence looks like paper.** Receipts and balance reports print, curl and can be laid side
  by side.
- **Sound** from the room: printer, drawer, keys, shop door.

## Assets

Public domain (CC0) textures, models and sounds come first, for example from Poly Haven and
ambientCG. Anything else must have a licence that allows redistribution, and every third-party file
is credited.

## Limits

- Original branding, screens and names only. No Post Office or Fujitsu logos or copied screens.
- No likeness of any real person.
- The game must stay playable with a keyboard and on a machine without a fast graphics card, so
  every action also works from a flat 2D view.

## Built so far

The counter is a Three.js scene with photographed wood and plaster, lit by a photographed room. The
screen and receipt roll are real HTML placed into it. The notes are invented and marked as play
money. It redraws only when something changes. `?view=flat` gives the flat view.

Not yet: sound, printer animation and scanned models.

## Credits

All CC0.

| File | Source |
|---|---|
| Wood texture | [ambientCG Wood051](https://ambientcg.com/view?id=Wood051) |
| Plaster texture | [ambientCG PaintedPlaster017](https://ambientcg.com/view?id=PaintedPlaster017) |
| Room lighting | [Poly Haven comfy_cafe](https://polyhaven.com/a/comfy_cafe) |
