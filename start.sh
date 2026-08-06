#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

npm run build
NODE_ENV=production node dist/server.cjs
