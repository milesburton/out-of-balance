#!/bin/sh
# Builds the game and copies it to your own web host. Safe to re-run.
set -eu
HOST="${DEPLOY_HOST:?set DEPLOY_HOST to user@host}"
cd "$(dirname "$0")/.."
npm run build
ssh "$HOST" 'mkdir -p ~/out-of-balance/site'
rsync -a --delete dist/ "$HOST:out-of-balance/site/"
rsync -a deploy/compose.yml "$HOST:out-of-balance/"
ssh "$HOST" 'cd ~/out-of-balance && docker compose up -d && sleep 2 && curl -fsS -o /dev/null http://127.0.0.1:8788/'
echo "Deployed to $HOST"
