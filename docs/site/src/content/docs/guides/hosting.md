---
title: Hosting
description: Where the game is published.
---

The game is static. It is published at https://milesburton.com/out-of-balance/ with GitHub Pages:
CI builds and deploys every push to `main` once the checks pass.

To run your own copy, `DEPLOY_HOST=user@host npm run deploy` copies the build to a machine with
Docker and serves it on `127.0.0.1:8788`.
