<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Blocks applying, posting and messaging until the user confirms their email (admin can switch this off). */
class EnsureEmailVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && ! $user->hasVerifiedEmail() && ! $user->isAdmin() && Setting::get('require_email_verification', true)) {
            return response()->json([
                'success' => false,
                'code' => 'email_unverified',
                'message' => 'Please verify your email address first. Check your inbox for the link, or resend it from your dashboard.',
            ], 403);
        }

        return $next($request);
    }
}
