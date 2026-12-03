<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\Company;
use App\Models\User;
use App\Models\UserActivity;
use App\Rules\Turnstile;
use App\Support\Defer;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private const EMAIL_FORMAT = '~\A[a-z0-9!#$%&\x27*+/=?^_\x60{|}\x7e-]+(?:\.[a-z0-9!#$%&\x27*+/=?^_\x60{|}\x7e-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\z~i';

    private const CITY_FORMAT = '~\A(?=.*\p{L})[\p{L}\p{M}\p{N} .,\x27’()-]+\z~u';

    // POST /api/register
    public function register(Request $request)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower(trim($request->input('email')))]);
        }

        if (is_string($request->input('phone'))) {
            $phone = str_replace([' ', '(', ')', '-'], '', trim($request->input('phone')));
            $request->merge(['phone' => $phone]);
        }

        $fields = $request->validate([
            'role' => 'required|in:seeker,employer',
            'name' => 'required|string|max:120',
            'email' => ['bail', 'required', 'string', 'max:190', 'email:rfc', 'regex:'.self::EMAIL_FORMAT, 'unique:users,email'],
            'password' => ['required', 'string', PasswordRule::min(8)->letters()->numbers()],
            'phone' => ['bail', 'required', 'string', 'regex:~\A(?:\+91)?[6-9][0-9]{9}\z~'],
            'city' => ['bail', 'required_if:role,seeker', 'nullable', 'string', 'min:2', 'max:100', 'regex:'.self::CITY_FORMAT],
            'experience_level' => 'nullable|in:fresher,experienced,freelancer',
            // Employer-only
            'company_name' => 'required_if:role,employer|nullable|string|max:150',
            'company_size' => 'nullable|string|max:20',
            'industry' => 'nullable|string|max:100',
            'captcha' => Turnstile::rules(),
        ], [
            'email.regex' => 'Enter a valid email address, such as you@gmail.com.',
            'phone.required' => 'Mobile number is required.',
            'phone.regex' => 'Enter a valid 10-digit Indian mobile number, with or without +91.',
            'city.required_if' => 'City is required.',
            'city.regex' => 'Enter a valid city or location name.',
        ]);

        $user = DB::transaction(function () use ($fields) {
            $user = User::create([
                'name' => $fields['name'],
                'email' => $fields['email'],
                'password' => $fields['password'],
                'role' => $fields['role'],
                'phone' => $fields['phone'],
                'city' => $fields['city'] ?? null,
                'experience_level' => $fields['role'] === 'seeker' ? ($fields['experience_level'] ?? null) : null,
                'last_login_at' => now(),
            ]);

            if ($user->isEmployer()) {
                Company::create([
                    'user_id' => $user->id,
                    'name' => $fields['company_name'],
                    'size' => $fields['company_size'] ?? null,
                    'industry' => $fields['industry'] ?? null,
                ]);
            }

            return $user;
        });

        Defer::run(fn () => $user->sendEmailVerificationNotification());

        $token = $user->createToken('web', ['*'], now()->addDays(30))->plainTextToken;

        UserActivity::record($user, 'account.registered');

        return $this->created(['user' => new UserResource($user->fresh()), 'token' => $token], 'Account created successfully');
    }

    // POST /api/login
    public function login(Request $request)
    {
        $fields = $request->validate([
            'email' => ['bail', 'required', 'string', 'max:190', 'email:rfc', 'regex:'.self::EMAIL_FORMAT],
            'password' => 'required|string',
            'remember' => 'sometimes|boolean',
        ], [
            'email.regex' => 'Enter a valid email address, such as you@gmail.com.',
        ]);

        $user = User::where('email', strtolower(trim($fields['email'])))->first();

        if (! $user || ! Hash::check($fields['password'], $user->password)) {
            return $this->fail('Invalid email or password', 401);
        }

        if (! $user->is_active) {
            return $this->fail('Your account has been suspended. Please contact support.', 403);
        }

        $user->forceFill(['last_login_at' => now()])->save();
        $expires = ($fields['remember'] ?? false) ? now()->addDays(30) : now()->addDay();
        $token = $user->createToken('web', ['*'], $expires)->plainTextToken;

        UserActivity::record($user, 'account.signed_in');

        return $this->ok(['user' => new UserResource($user), 'token' => $token], 'Logged in successfully');
    }

    // POST /api/logout — revokes only the token used for this request
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return $this->ok(null, 'Logged out successfully');
    }

    // POST /api/forgot-password
    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => 'required|email', 'captcha' => Turnstile::rules()]);

        // Same response whether or not the account exists (prevents email enumeration).
        $email = strtolower($request->email);
        Defer::run(fn () => Password::sendResetLink(['email' => $email]));

        $localMailLog = app()->environment('local') && config('mail.default') === 'log';

        return $this->ok(
            ['local_mail_log' => $localMailLog],
            $localMailLog
                ? 'If an account exists, look for the password reset link in the Laravel log.'
                : 'If an account exists, check your inbox for a password reset link.'
        );
    }

    // POST /api/reset-password
    public function resetPassword(Request $request)
    {
        $request->validate([
            'token' => 'required|string',
            'email' => 'required|email',
            'password' => ['required', 'string', PasswordRule::min(8)->letters()->numbers()],
        ]);

        $email = strtolower($request->email);
        $status = DB::transaction(function () use ($email, $request) {
            // Serialize concurrent resets for this account before the broker checks the token.
            User::where('email', $email)->lockForUpdate()->first(['id']);

            return Password::reset(
                ['email' => $email, 'password' => $request->password, 'token' => $request->token],
                function (User $user, string $password) {
                    if ($user->role === User::ROLE_SUPER_ADMIN && strlen($password) < 12) {
                        throw ValidationException::withMessages(['password' => 'Super Admin passwords need at least 12 characters.']);
                    }

                    $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
                    $user->tokens()->delete();
                    DB::afterCommit(function () use ($user) {
                        UserActivity::record($user, 'password.reset');
                        event(new PasswordReset($user));
                    });
                }
            );
        });

        if ($status !== Password::PASSWORD_RESET) {
            return $this->fail('This reset link is invalid or has expired. Please request a new one.', 422);
        }

        return $this->ok(null, 'Your password has been reset. You can now log in.');
    }
}
