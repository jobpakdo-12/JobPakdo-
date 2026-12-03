<?php

namespace App\Http\Middleware;

use App\Models\UserActivity;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RecordUserActivity
{
    public function handle(Request $request, Closure $next, string $event): Response
    {
        $user = $request->user();
        $response = $next($request);

        if ($user && $response->isSuccessful()) {
            UserActivity::record($user, $event);
        }

        return $response;
    }
}
