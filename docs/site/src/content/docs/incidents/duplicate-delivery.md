---
title: Duplicate delivery
description: The first level and the real bug behind it.
---

## The real bug

The "Dalmellington" or branch outreach bug was in Horizon Online. These facts come from
[Appendix 2 to Bates v Post Office (No 6)](https://www.judiciary.uk/wp-content/uploads/2019/12/bates-v-post-office-appendix-2.pdf)
\[2019\] EWHC 3408 (QB), paragraphs 163 to 171.

- A postmaster tried to transfer £8,000 to an outreach branch and ended up with a £32,000
  transaction.
- A forced logout did not close an earlier script properly, so the pouch delivery screen still
  showed with Enter enabled. Each further press repeated the transaction.
- Its effects were experienced between 2010 and 2015.
- A Fujitsu investigation in December 2015 identified 112 potential occurrences over five years,
  108 of which had been corrected at the time.
- A code fix was rolled out in January 2016.

## How the game differs

The real example was a transfer **out** of a core branch. The level books a delivery **in**, so the
repeat shows up as a shortfall in the drawer, which is easier to follow on a first level. It is a
simplification, not a reconstruction.

## The level

A £8,000 pouch arrives. Enter is pressed two to four times, chosen by the seed. Each extra press
books another £8,000 that is not in the drawer.

| Safeguards | Outcome |
|---|---|
| None, with no dispute or a weak one | Blamed |
| None, dispute citing the slip and a booking record | Proved |
| Manifest reconciliation | Detected |
| Idempotency key | Prevented |
