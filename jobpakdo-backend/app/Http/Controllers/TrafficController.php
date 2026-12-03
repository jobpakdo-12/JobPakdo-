<?php

namespace App\Http\Controllers;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TrafficController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'id' => ['required', 'uuid'],
            'visitor' => ['required', 'uuid'],
            'page' => ['required', 'string', 'max:100', 'regex:~\A/(?:jobs(?:/[0-9]{1,20})?|companies(?:/[0-9]{1,20})?|blog(?:/:slug)?|pricing|contact|help|about|careers|terms|privacy|cookies|feed|profile/:id|messages|login|register|forgot-password|(?:seeker|employer)/(?:dashboard|applied|saved|resume|notifications|settings|jobs|applications|search|company|posts|subscription))?\z~'],
        ]);

        DB::table('traffic_views')->insertOrIgnore([
            'id' => strtolower($data['id']),
            'visitor_hash' => hash('sha256', strtolower($data['visitor'])),
            'page' => $data['page'],
            'viewed_on' => CarbonImmutable::now('Asia/Kolkata')->toDateString(),
        ]);

        return response()->noContent();
    }

    public function index(Request $request)
    {
        $data = $request->validate(['days' => 'sometimes|integer|in:7,30,90']);
        $days = (int) ($data['days'] ?? 30);
        $today = CarbonImmutable::now('Asia/Kolkata')->startOfDay();
        $start = $today->subDays($days - 1);
        $views = DB::table('traffic_views')->whereBetween('viewed_on', [$start->toDateString(), $today->toDateString()]);

        $dailyCounts = (clone $views)->selectRaw('viewed_on, COUNT(*) AS views')
            ->groupBy('viewed_on')->pluck('views', 'viewed_on');

        $daily = [];
        for ($date = $start; $date <= $today; $date = $date->addDay()) {
            $day = $date->toDateString();
            $daily[] = ['day' => $day, 'views' => (int) ($dailyCounts[$day] ?? 0)];
        }

        return $this->ok([
            'views' => array_sum(array_column($daily, 'views')),
            'visitors' => (clone $views)->distinct()->count('visitor_hash'),
            'daily' => $daily,
            'pages' => $views->selectRaw('page, COUNT(*) AS views')
                ->groupBy('page')->orderByDesc('views')->orderBy('page')->limit(20)->get(),
        ]);
    }
}
