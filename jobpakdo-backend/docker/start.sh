#!/bin/sh
set -eu

# Render mounts the persistent disk at storage/app when the service starts.
mkdir -p storage/app/private storage/app/public
chown www-data:www-data storage/app storage/app/private storage/app/public

exec apache2-foreground
