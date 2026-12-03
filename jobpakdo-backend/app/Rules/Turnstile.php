<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Http;

/**
 * Cloudflare Turnstile bot check (free). Active when both Turnstile keys are set,
 * so local development and tests work without it.
 */
class Turnstile implements ValidationRule
{
    public static function enabled(): bool
    {
        return (bool) (config('services.turnstile.site_key') && config('services.turnstile.secret'));
    }

    public static function rules(): array
    {
        return self::enabled() ? ['bail', 'required', 'string', new self] : [];
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! self::enabled()) {
            return;
        }
        if (! is_string($value) || $value === '') {
            $fail('Please complete the security check.');

            return;
        }
        try {
            $res = Http::asForm()->timeout(8)->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                'secret' => config('services.turnstile.secret'),
                'response' => $value,
                'remoteip' => request()->ip(),
            ]);
            if (! $res->json('success')) {
                $fail('The security check failed. Please try again.');
            }
        } catch (\Throwable $e) {
            report($e);
            $fail('We could not verify the security check. Please try again.');
        }
    }
}
