<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UserActivity;
use App\Support\EmailVerificationCode;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\Request;

class EmailVerificationController extends Controller
{
    // GET /api/email/verify/{id}/{hash}?expires=&signature=  (signed; called by the /verify-email page)
    public function verify(Request $request, int $id, string $hash)
    {
        $user = User::findOrFail($id);
        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return $this->fail('This verification link is invalid.', 403);
        }
        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            UserActivity::record($user, 'email.verified');
            event(new Verified($user));
        }

        return $this->ok(['verified' => true], 'Your email is verified. You are all set!');
    }

    public function confirmCode(Request $request)
    {
        $input = $request->validate(['code' => ['required', 'string', 'regex:/\A[0-9]{6}\z/']]);
        if (! EmailVerificationCode::verify($request->user(), $input['code'])) {
            return $this->fail('That code is incorrect, expired, or out of attempts. Check it or request a new code.', 422);
        }

        return $this->ok(['verified' => true], 'Your email is verified.');
    }

    // POST /api/email/verification-notification
    public function resend(Request $request)
    {
        $user = $request->user();
        if ($user->hasVerifiedEmail()) {
            return $this->ok(null, 'Your email is already verified.');
        }
        try {
            $user->sendEmailVerificationNotification();
        } catch (\Throwable $exception) {
            report($exception);

            return $this->fail('We could not send the verification email right now. Please try again later.', 503);
        }

        if (app()->environment('local') && config('mail.default') === 'log') {
            return $this->ok(null, 'Local test mode: use the verification code from the Laravel mail log.');
        }

        return $this->ok(null, 'Verification email submitted. Check your inbox and spam folder.');
    }
}
