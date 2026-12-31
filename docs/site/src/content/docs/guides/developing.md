---
title: Developing
description: Setting up and checking the project.
---

Needs Node 24 or later.

```bash
npm install     # also points git at the tracked .husky hooks
npm run dev     # play the counter; ?seed=N picks the day
npm run check   # format, lint, types, tests with coverage
npx playwright install chromium && npm run e2e   # browser test
cd docs/site && npm install && npm run dev
```

Commits follow Conventional Commits. The hooks check the message and run `npm run check`.
