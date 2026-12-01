#!/bin/sh
set -e
php artisan config:cache
php artisan route:cache
php artisan migrate --force
if [ "$(php artisan tinker --execute='echo \App\Models\Product::count();' | tail -n1)" = "0" ]; then
  php artisan db:seed --force
fi
exec php artisan serve --no-reload --host 0.0.0.0 --port "${PORT}"
