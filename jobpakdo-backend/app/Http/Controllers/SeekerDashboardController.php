<?php

namespace App\Http\Controllers;

use App\Http\Resources\ApplicationResource;
use App\Http\Resources\JobResource;
use App\Models\Application;
use App\Models\Job;
use App\Support\Personalize;
use Illuminate\Http\Request;

class SeekerDashboardController extends Controller
{
    // GET /api/seeker/dashboard
    public function __invoke(Request $request)
    {
        $user = $request->user();

        $recent = Application::where('user_id', $user->id)->with('job.companyProfile')->latest('id')->limit(5)->get();
        $interviews = Application::where('user_id', $user->id)
            ->where('status', 'interview')->where('interview_at', '>=', now()->startOfDay())
            ->with('job.companyProfile')->orderBy('interview_at')->limit(5)->get();

        // Simple recommendations: match skills / headline / city, skip jobs already applied to.
        $appliedIds = Application::where('user_id', $user->id)->pluck('job_id');
        $terms = collect($user->skills ?? [])->take(5)->push($user->headline)->filter();
        $recommended = Job::visibleTo($user)->with('companyProfile')->whereNotIn('id', $appliedIds)
            ->when($terms->isNotEmpty() || $user->city, function ($q) use ($terms, $user) {
                $q->where(function ($w) use ($terms, $user) {
                    foreach ($terms as $t) {
                        $w->orWhere('title', 'like', "%{$t}%")->orWhere('skills', 'like', "%{$t}%");
                    }
                    if ($user->city) {
                        $w->orWhere('location', 'like', "%{$user->city}%");
                    }
                });
            })
            ->orderByDesc('featured')->latest('id')->limit(4)->get();

        if ($recommended->count() < 4) {
            $recommended = $recommended->concat(
                Job::visibleTo($user)->with('companyProfile')->whereNotIn('id', $appliedIds->concat($recommended->pluck('id')))
                    ->orderByDesc('featured')->latest('id')->limit(4 - $recommended->count())->get()
            );
        }
        Personalize::jobs($request, $recommended->pluck('id'));

        $counts = Application::where('user_id', $user->id)->selectRaw('status, count(*) as c')->groupBy('status')->pluck('c', 'status');

        return $this->ok([
            'profile_completion' => $user->profileCompletion(),
            'stats' => [
                'applied' => (int) $counts->sum(),
                'interviews' => (int) ($counts['interview'] ?? 0),
                'offers' => (int) (($counts['offer'] ?? 0) + ($counts['hired'] ?? 0)),
                'saved' => $user->savedJobs()->count(),
            ],
            'recent_applications' => ApplicationResource::collection($recent),
            'interviews' => $interviews->map(fn ($a) => [
                'id' => $a->id,
                'company' => $a->job?->companyProfile?->name ?? $a->job?->company,
                'role' => $a->job?->title,
                'time' => $a->interview_at?->format('M j, g:i A'),
            ]),
            'recommended' => JobResource::collection($recommended),
            'is_premium' => $user->isPremium(),
        ]);
    }
}
