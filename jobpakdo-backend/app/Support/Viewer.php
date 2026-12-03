<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\Auth;

/**
 * Resolves the current user on routes that are public but personalise output
 * when a valid Bearer token is present (e.g. job list shows "saved" state).
 */
class Viewer
{
    public static function user(): ?User
    {
        $user = Auth::guard('sanctum')->user();

        return $user && $user->is_active ? $user : null;
    }
}
