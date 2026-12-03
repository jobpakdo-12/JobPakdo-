<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Catch N+1 queries and silent mass-assignment drops during development.
        Model::preventLazyLoading(! $this->app->isProduction());

        // Password reset emails link to the React app, not to Laravel.
        ResetPassword::createUrlUsing(function ($user, string $token) {
            $fragment = http_build_query([
                'token' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ], encoding_type: PHP_QUERY_RFC3986);

            return rtrim(config('app.frontend_url'), '/').'/reset-password#'.$fragment;
        });

        // General API traffic. Visitors are limited per IP generously because many Indian users share one
        // public IP (mobile carrier NAT, offices); signed-in users are limited per account.
        RateLimiter::for('api', fn (Request $request) => $request->user()
            ? Limit::perMinute(300)->by('u'.$request->user()->id)
            : Limit::perMinute(600)->by('ip'.$request->ip()));
        RateLimiter::for('auth', fn (Request $request) => [
            Limit::perMinute(10)->by($request->ip()),
            Limit::perMinute(5)->by(strtolower((string) $request->input('email')).'|'.$request->ip()),
        ]);
        RateLimiter::for('forms', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));
    }
}
