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
    if (preg_match('~\A(mongodb(?:\+srv)?://)([^:]+):([^@]+)@([^/?]+)(?:/[^?]*)?(?:\?(.*))?\z~', $uri, $parts)) {
        parse_str($parts[5] ?? '', $options);
        unset($options['ssl']);
        $options['tls'] = true;
        $options['username'] = rawurldecode($parts[2]);
        $options['password'] = rawurldecode($parts[3]);
        $options['serverSelectionTimeoutMS'] = 3000;
        foreach ([
            'raw_without_overrides' => [$uri, []],
            'host_only' => [$parts[1].$parts[4], []],
            'credentials_only' => [$parts[1].$parts[2].':'.$parts[3].'@'.$parts[4], []],
            'tls_only' => [$parts[1].$parts[4].'/?tls=true', []],
            'auth_source_only' => [$parts[1].$parts[4].'/?authSource=admin', []],
            'replica_only' => [$parts[1].$parts[4].'/?replicaSet='.rawurlencode($options['replicaSet'] ?? ''), []],
            'with_tls_and_credentials' => [$parts[1].$parts[2].':'.$parts[3].'@'.$parts[4].'/?tls=true', []],
            'credential_options_only' => [$parts[1].$parts[4], array_intersect_key($options, array_flip(['username', 'password']))],
            'separate_options' => [$parts[1].$parts[4], $options],
        ] as $variant => [$address, $driverOptions]) {
            $step = 'constructor';
            try {
                $candidate = new MongoDB\Driver\Manager($address, $driverOptions);
                if ($variant === 'separate_options') {
                    $step = 'ping';
                    $candidate->executeCommand('admin', new MongoDB\Driver\Command(['ping' => 1]));
                }
                fwrite(STDERR, "Mongo variant $variant: $step succeeded\n");
            } catch (Throwable $error) {
                fwrite(STDERR, sprintf("Mongo variant %s: %s %s code=%d\n", $variant, $step, $error::class, $error->getCode()));
            }
        }
    }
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
