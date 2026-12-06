#!/bin/sh
set -eu

export DB_CONNECTION=sqlite
export DB_DATABASE=/var/www/html/database/database.sqlite

touch "$DB_DATABASE"
chown www-data:www-data database "$DB_DATABASE"
runuser -u www-data -- php artisan migrate --force
runuser -u www-data -- php <<'PHP'
<?php
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if (config('activity.store') === 'mongodb') {
    $uri = (string) config('activity.mongodb_uri');
    $envUri = getenv('MONGODB_URI');
    $scheme = str_starts_with($uri, 'mongodb+srv://') ? 'srv' : (str_starts_with($uri, 'mongodb://') ? 'standard' : 'invalid');
    fwrite(STDERR, sprintf("Mongo startup probe: scheme=%s length=%d matches_env=%s driver=%s\n", $scheme, strlen($uri), $uri === $envUri ? 'yes' : 'no', phpversion('mongodb') ?: 'missing'));
    $stage = 'constructor';
    try {
        $manager = new MongoDB\Driver\Manager($uri, ['serverSelectionTimeoutMS' => 3000, 'socketTimeoutMS' => 5000]);
        $stage = 'ping';
        $manager->executeCommand('admin', new MongoDB\Driver\Command(['ping' => 1]));
        fwrite(STDERR, "Mongo startup probe: ping succeeded\n");
    } catch (Throwable $error) {
        $flags = [];
        foreach (['failed to parse', 'invalid uri', 'invalid option', 'authentication', 'timed out', 'server selection', 'dns', 'invalid host', 'invalid port', 'unescaped', 'utf-8'] as $hint) {
            if (stripos($error->getMessage(), $hint) !== false) {
                $flags[] = $hint;
            }
        }
        fwrite(STDERR, sprintf("Mongo startup probe: stage=%s exception=%s code=%d hints=%s\n", $stage, $error::class, $error->getCode(), implode(',', $flags)));
    }
}
PHP
exec sh docker/start.sh
