<?php

namespace App\Http\Controllers;

use App\Http\Resources\ApplicationResource;
use App\Http\Resources\JobResource;
use App\Models\Application;
use App\Models\Job;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;

class EmployerDashboardController extends Controller
{
    // GET /api/employer/dashboard
    public function __invoke(Request $request)
    {
        $user = $request->user();
        $company = $user->company;
        $jobIds = Job::where('user_id', $user->id)->pluck('id');
        $apps = Application::whereIn('job_id', $jobIds);

        $activeJobs = Job::where('user_id', $user->id)->where('status', 'live')->count();
        $newJobsThisMonth = Job::where('user_id', $user->id)->where('created_at', '>=', now()->startOfMonth())->count();
        $totalApps = (clone $apps)->count();
        $appsThisWeek = (clone $apps)->where('created_at', '>=', now()->subDays(7))->count();
        $upcoming = (clone $apps)->where('status', 'interview')->where('interview_at', '>=', now())
            ->with(['user', 'job'])->orderBy('interview_at')->limit(5)->get();
        $interviewsScheduled = (clone $apps)->where('status', 'interview')->where('interview_at', '>=', now())->count();
        $interviewsToday = (clone $apps)->where('status', 'interview')->whereDate('interview_at', today())->count();

        // Applications per day for the last 7 days.
        $byDay = (clone $apps)->where('created_at', '>=', now()->subDays(6)->startOfDay())
            ->get(['created_at'])->groupBy(fn ($a) => $a->created_at->format('Y-m-d'))->map->count();
        $chart = collect(CarbonPeriod::create(now()->subDays(6)->startOfDay(), now()->startOfDay()))
            ->map(fn ($d) => ['day' => $d->format('D'), 'apps' => (int) ($byDay[$d->format('Y-m-d')] ?? 0)])->values();

        $recentApplicants = (clone $apps)->with(['job.companyProfile', 'user.resume', 'user.activeSubscription'])->latest('id')->limit(5)->get();
        $jobs = Job::where('user_id', $user->id)->whereIn('status', ['live', 'paused'])->with('companyProfile')
            ->withCount('applications')->latest('id')->limit(5)->get();

        return $this->ok([
            'company' => $company ? ['id' => $company->id, 'name' => $company->name, 'verified' => (bool) $company->verified] : null,
            'stats' => [
                'active_jobs' => $activeJobs,
                'new_jobs_this_month' => $newJobsThisMonth,
                'total_applications' => $totalApps,
                'applications_this_week' => $appsThisWeek,
                'interviews_scheduled' => $interviewsScheduled,
                'interviews_today' => $interviewsToday,
                'followers' => $company ? $company->followers()->count() : 0,
            ],
            'chart' => $chart,
            'upcoming_interviews' => $upcoming->map(fn ($a) => [
                'id' => $a->id,
                'name' => $a->user?->name,
                'role' => $a->job?->title,
                'time' => $a->interview_at?->format('M j, g:i A'),
            ]),
            'recent_applicants' => ApplicationResource::collection($recentApplicants),
            'active_jobs' => JobResource::collection($jobs),
        ]);
    }
}
