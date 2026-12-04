#!/bin/sh
set -eu

export DB_CONNECTION=sqlite
export DB_DATABASE=/var/www/html/database/database.sqlite

touch "$DB_DATABASE"
chown www-data:www-data database "$DB_DATABASE"
runuser -u www-data -- php artisan migrate --force
exec sh docker/start.sh
