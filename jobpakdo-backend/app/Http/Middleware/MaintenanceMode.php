<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use App\Support\Viewer;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Admin-controlled maintenance switch (Admin → Settings → General). Admins and login keep working. */
class MaintenanceMode
{
    private const ALWAYS_ALLOWED = ['api/login', 'api/me', 'api/logout', 'api/settings/public'];

    public function handle(Request $request, Closure $next): Response
    {
        if (! Setting::get('maintenance_mode')) {
            return $next($request);
        }

        if (in_array($request->path(), self::ALWAYS_ALLOWED, true) || str_starts_with($request->path(), 'api/admin') || str_starts_with($request->path(), 'api/webhooks')) {
            return $next($request);
        }

        if (Viewer::user()?->isAdmin()) {
            return $next($request);
        }

        return response()->json([
            'success' => false,
            'message' => 'JobPakdo is undergoing scheduled maintenance. Please try again shortly.',
            'maintenance' => true,
        ], 503);
    }
}
