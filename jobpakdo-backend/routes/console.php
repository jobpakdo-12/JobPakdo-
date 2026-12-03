<?php

use App\Models\User;
use App\Support\MongoUserActivity;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('jobpakdo:mongo-activity-setup', function () {
    if (! extension_loaded('mongodb')) {
        $this->error('PHP MongoDB extension is missing. Check php --ri mongodb.');

        return 1;
    }

    try {
        app(MongoUserActivity::class)->prepare();
    } catch (\Throwable $exception) {
        $this->error('MongoDB setup failed ('.class_basename($exception).'). Check the MongoDB service, database name and connection settings.');

        return 1;
    }

    $this->info('MongoDB is reachable and the activity indexes are ready.');

    return 0;
})->purpose('Check MongoDB access and prepare the activity collection');

Artisan::command('jobpakdo:mongo-sync-users', function () {
    if (! MongoUserActivity::enabled()) {
        $this->error('Set ACTIVITY_STORE=mongodb before syncing accounts.');

        return 1;
    }

    $synced = 0;
    try {
        $store = app(MongoUserActivity::class);
        User::query()->select('id')->chunkById(100, function ($users) use ($store, &$synced) {
            foreach ($users as $user) {
                DB::transaction(function () use ($user, $store, &$synced) {
                    $account = User::whereKey($user->id)->lockForUpdate()->first();
                    if ($account) {
                        $store->syncAccount($account);
                        $synced++;
                    }
                });
            }
        });
    } catch (\Throwable $exception) {
        $this->error("Stopped after syncing {$synced} accounts (".class_basename($exception).'). Check the MongoDB connection and retry.');

        return 1;
    }

    $this->info("Synced {$synced} accounts to MongoDB users.");

    return 0;
})->purpose('Sync existing account contact details to MongoDB');

// php artisan jobpakdo:create-admin
Artisan::command('jobpakdo:create-admin {email?} {--name=JobPakdo Admin}', function (?string $email = null) {
    $email = strtolower($email ?: $this->ask('Admin email'));
    $password = $this->secret('Password (min 8 characters, letters + numbers)');
    if (strlen((string) $password) < 8) {
        $this->error('Password must be at least 8 characters.');

        return 1;
    }
    $user = User::firstOrNew(['email' => $email]);
    if ($user->role === User::ROLE_SUPER_ADMIN) {
        $this->error('Use jobpakdo:create-super-admin to update that account.');

        return 1;
    }

    $user->fill(['name' => $this->option('name'), 'role' => 'admin', 'is_active' => true, 'password' => $password])->save();
    $this->info("Admin account ready: {$email}");
})->purpose('Create or promote an admin account');

Artisan::command('jobpakdo:create-super-admin {email} {--name=JobPakdo Super Admin}', function (string $email) {
    $email = strtolower(trim($email));
    if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $this->error('Enter a valid email address.');

        return 1;
    }

    $user = User::firstOrNew(['email' => $email]);
    if ($user->exists && ! $user->isAdmin()) {
        $this->error('Use a new email address or the email of an existing admin.');

        return 1;
    }

    $password = $this->secret('New password (at least 12 characters)');
    if (strlen((string) $password) < 12) {
        $this->error('Password must be at least 12 characters.');

        return 1;
    }

    DB::transaction(function () use ($user, $password) {
        $user->fill([
            'name' => $user->name ?? $this->option('name'),
            'role' => User::ROLE_SUPER_ADMIN,
            'is_active' => true,
            'password' => $password,
        ]);
        $user->setRememberToken(null);
        $user->save();
        $user->tokens()->delete();
    });
    $this->info("Super admin account ready: {$email}");
})->purpose('Create a super admin or promote an existing admin');

// Job-alert e-mails for free accounts (Premium members get theirs instantly when a job goes live).
Artisan::command('jobpakdo:job-alerts', function () {
    $this->info('Job alerts sent: '.\App\Support\JobAlerts::sendDaily());
})->purpose('Send daily job-alert e-mails');
Schedule::command('jobpakdo:job-alerts')->dailyAt('09:00')->timezone('Asia/Kolkata');

Artisan::command('jobpakdo:weekly-digest', function () {
    $this->info('Weekly summaries sent: '.\App\Support\JobAlerts::sendWeekly());
})->purpose('Send the Monday summary e-mail');
Schedule::command('jobpakdo:weekly-digest')->weeklyOn(1, '09:30')->timezone('Asia/Kolkata');

// Mark subscriptions past their end date as expired (runs via `php artisan schedule:run` cron).
Schedule::call(function () {
    \App\Models\Subscription::where('status', 'active')->whereNotNull('ends_at')->where('ends_at', '<', now())->update(['status' => 'expired']);
})->daily()->name('expire-subscriptions');

// Clean up expired Sanctum tokens.
Schedule::command('sanctum:prune-expired --hours=24')->daily();
