<?php

namespace App\Support;

/**
 * Runs work (mostly e-mail) after the HTTP response has been sent, so users never wait on SMTP.
 * The project uses the "sync" queue (see README), so this is the lightweight alternative to queued jobs.
 * Each piece of work runs exactly once, even when the application instance is reused between requests.
 * Outside HTTP (console commands, scheduler) work runs immediately. Failures are logged, never thrown.
 */
class Defer
{
    /** @var array<int, callable> */
    private static array $queue = [];

    private static ?int $registeredFor = null;

    public static function run(callable $work): void
    {
        if (app()->runningInConsole() && ! app()->runningUnitTests()) {
            self::safely($work);

            return;
        }

        self::$queue[] = $work;
        $appId = spl_object_id(app());
        if (self::$registeredFor !== $appId) {
            self::$registeredFor = $appId;
            app()->terminating(fn () => self::flush());
        }
    }

    public static function flush(): void
    {
        while ($work = array_shift(self::$queue)) {
            self::safely($work);
        }
    }

    private static function safely(callable $work): void
    {
        try {
            $work();
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
