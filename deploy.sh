#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/adwitix/AdwitiX-Vehicle-Master"

if [ ! -d "$APP_DIR" ]; then
  echo "Application directory not found: $APP_DIR"
  exit 1
fi

cd "$APP_DIR"

npm ci
npm run build

mysql -h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u "${DB_USER:-adwitix_user}" -p"${DB_PASSWORD}" "${DB_NAME:-adwitix_vehicle_db}" < db/init.sql

if command -v pm2 >/dev/null 2>&1; then
  pm2 startOrReload ecosystem.config.js
  pm2 save
else
  npm install -g pm2
  pm2 start ecosystem.config.js
  pm2 save
fi

echo "Deployment finished successfully."
