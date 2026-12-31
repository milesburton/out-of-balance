---
title: Safeguards
description: What each safeguard does and does not do.
---

The player has 4 points to spend before replaying the day.

| Safeguard | Cost | Duplicate delivery | Remote alteration | One-sided transfer |
|---|---|---|---|---|
| Idempotency key | 3 | Prevents | No help | No help |
| Manifest reconciliation | 2 | Detects afterwards | No help | No help |
| Write both halves or neither | 3 | No help | No help | Prevents |
| Tamper-evident log the branch can read | 2 | No help | Lets you prove it | Lets you prove it |
| Two-person approval | 3 | No help | Prevents | No help |

Four points buy one prevention, or the two cheaper safeguards. There are three faults, so no purchase
covers everything. "Open the next day" keeps what was bought without saying which fault is coming.
