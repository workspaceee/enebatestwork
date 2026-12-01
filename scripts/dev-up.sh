#!/usr/bin/env bash
# Idempotent dev bootstrap for the Emergent preview container.
# Installs PHP 8.3 + Composer + PostgreSQL 17 (pg_trgm) if missing, starts Postgres and Laravel on :8002.
# The container is recreated between chats: run this first in every new chat.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
APP=/app/marketplace
LOG=/var/log/marketplace.log

if ! command -v php >/dev/null 2>&1 || ! php -v | grep -q "PHP 8.3"; then
  echo "[dev-up] installing PHP 8.3"
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl gnupg lsb-release apt-transport-https >/dev/null
  curl -fsSL https://packages.sury.org/php/apt.gpg -o /usr/share/keyrings/sury-php.gpg
  echo "deb [signed-by=/usr/share/keyrings/sury-php.gpg] https://packages.sury.org/php/ bookworm main" > /etc/apt/sources.list.d/sury-php.list
  apt-get update -qq
  apt-get install -y -qq php8.3-cli php8.3-pgsql php8.3-mbstring php8.3-xml php8.3-intl php8.3-bcmath php8.3-zip php8.3-curl php8.3-sqlite3 unzip >/dev/null
fi

if ! command -v composer >/dev/null 2>&1; then
  echo "[dev-up] installing Composer"
  curl -fsSL https://getcomposer.org/installer -o /tmp/composer-setup.php
  php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer --quiet
fi

if [ ! -x /usr/lib/postgresql/17/bin/postgres ]; then
  echo "[dev-up] installing PostgreSQL 17"
  curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor -o /usr/share/keyrings/pgdg.gpg
  echo "deb [signed-by=/usr/share/keyrings/pgdg.gpg] https://apt.postgresql.org/pub/repos/apt bookworm-pgdg main" > /etc/apt/sources.list.d/pgdg.list
  apt-get update -qq
  apt-get install -y -qq postgresql-17 postgresql-contrib-17 >/dev/null || apt-get install -y -qq postgresql-17 >/dev/null
fi

# Start Postgres cluster
PGDATA=/var/lib/postgresql/17/main
if ! pg_lsclusters 2>/dev/null | grep -q "17 *main"; then
  pg_createcluster 17 main >/dev/null || true
fi
pg_ctlcluster 17 main start 2>/dev/null || true
for i in $(seq 1 20); do su postgres -c "pg_isready -q" && break; sleep 1; done
su postgres -c "psql -tAc \"SELECT 1 FROM pg_roles WHERE rolname='nemx'\"" | grep -q 1 || \
  su postgres -c "psql -c \"CREATE ROLE nemx LOGIN PASSWORD 'nemx' SUPERUSER\"" >/dev/null
su postgres -c "psql -tAc \"SELECT 1 FROM pg_database WHERE datname='nemx'\"" | grep -q 1 || \
  su postgres -c "createdb -O nemx nemx"
su postgres -c "psql -tAc \"SELECT 1 FROM pg_database WHERE datname='nemx_test'\"" | grep -q 1 || \
  su postgres -c "createdb -O nemx nemx_test"

if [ -f "$APP/artisan" ]; then
  cd "$APP"
  [ -d vendor ] || composer install --no-interaction --quiet
  [ -f .env ] || { cp .env.example .env; php artisan key:generate --force >/dev/null; }
  # Emergent preview hosts change per session: trust any preview subdomain for Sanctum cookies.
  sed -i 's|^SANCTUM_STATEFUL_DOMAINS=.*|SANCTUM_STATEFUL_DOMAINS=*.preview.emergentagent.com,*.preview.emergentcf.cloud,localhost,localhost:3000,127.0.0.1:8002|' .env
  if [ "$(su postgres -c "psql -d nemx -tAc \"SELECT to_regclass('public.products') IS NOT NULL\"")" != "t" ]; then
    php artisan migrate --seed --force
  else
    php artisan migrate --force
  fi
  pkill -f "artisan serve" 2>/dev/null || true
  pkill -f "php.*-S 127.0.0.1:8002" 2>/dev/null || true
  sleep 1
  PHP_CLI_SERVER_WORKERS=4 nohup php artisan serve --no-reload --host 127.0.0.1 --port 8002 >> "$LOG" 2>&1 &
  sleep 2
  curl -s -o /dev/null -w "[dev-up] laravel health: %{http_code}\n" http://127.0.0.1:8002/api/v1/health || true
fi
echo "[dev-up] done"
