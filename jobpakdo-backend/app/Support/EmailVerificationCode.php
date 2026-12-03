<?php

namespace App\Support;

use App\Models\User;
use App\Models\UserActivity;
use App\Notifications\VerifyEmailAddress;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\DB;

class EmailVerificationCode
{
    public static function send(User $user): void
    {
        $code = sprintf('%06d', random_int(0, 999999));

        DB::table('email_verification_codes')->upsert([
            'user_id' => $user->getKey(),
            'code_hash' => self::digest($user, $code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(10)->timestamp,
        ], ['user_id'], ['code_hash', 'attempts', 'expires_at']);

        $user->notify(new VerifyEmailAddress($code));
    }

    public static function verify(User $user, string $code): bool
    {
        $verified = DB::transaction(function () use ($user, $code) {
            $account = User::whereKey($user->getKey())->lockForUpdate()->firstOrFail();
            if ($account->hasVerifiedEmail()) {
                return $account;
            }

            $query = DB::table('email_verification_codes')->where('user_id', $account->getKey());
            $challenge = (clone $query)->lockForUpdate()->first();
            if (! $challenge || $challenge->expires_at <= now()->timestamp || $challenge->attempts >= 5) {
                return null;
            }
            if (! hash_equals($challenge->code_hash, self::digest($account, $code))) {
                $query->increment('attempts');

                return null;
            }

            $account->markEmailAsVerified();
            $query->delete();

            return $account;
        }, 3);

        if ($verified?->wasChanged('email_verified_at')) {
            UserActivity::record($verified, 'email.verified');
            event(new Verified($verified));
        }

        return $verified !== null;
    }

    private static function digest(User $user, string $code): string
    {
        return hash_hmac('sha256', $user->getKey().'|'.$user->getEmailForVerification().'|'.$code, config('app.key'));
    }
}
