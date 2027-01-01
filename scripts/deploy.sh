#!/usr/bin/env bash
set -euo pipefail

umask 077
key="$RUNNER_TEMP/wimt"
trap 'rm -f "$key" "$key.hosts"' EXIT
printf '%s\n' "$DEPLOY_KEY" > "$key"
printf '%s\n' "$KNOWN_HOSTS" > "$key.hosts"
tar -cf - dist package.json production.js server.js categories.js seed.js |
  ssh -T -i "$key" -o BatchMode=yes -o IdentitiesOnly=yes -o ConnectTimeout=15 \
    -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$key.hosts" \
    "$DEPLOY_HOST" "deploy $GITHUB_SHA"
