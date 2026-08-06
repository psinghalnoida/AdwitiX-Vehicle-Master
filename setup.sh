#!/usr/bin/env bash
set -euo pipefail

sudo apt-get update
sudo apt-get install -y curl gnupg ca-certificates lsb-release nginx mysql-server

if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

sudo systemctl enable nginx
sudo systemctl start nginx

sudo mysql -e "CREATE DATABASE IF NOT EXISTS adwitix_vehicle_db;"
sudo mysql -e "CREATE USER IF NOT EXISTS 'adwitix_user'@'%' IDENTIFIED BY 'replace_with_strong_password';"
sudo mysql -e "GRANT ALL PRIVILEGES ON adwitix_vehicle_db.* TO 'adwitix_user'@'%'; FLUSH PRIVILEGES;"

echo "Initial setup complete. Configure .env.production before deployment."
