<?php

namespace App\Http\Controllers;

use App\Http\Resources\JobResource;
use App\Models\Job;
use App\Models\Setting;
use App\Support\Personalize;
use Illuminate\Http\Request;

class SavedJobController extends Controller
{
    // GET /api/saved-jobs
    public function index(Request $request)
    {
        $jobs = $request->user()->savedJobs()->with('companyProfile')->orderByPivot('created_at', 'desc')
            ->paginate($this->perPage($request, 24, 100));
        Personalize::jobs($request, $jobs->pluck('id'));

        return $this->paginated($jobs, JobResource::class, [
            'limit' => $request->user()->isPremium() ? null : (int) Setting::get('free_saved_jobs_limit', 5),
        ]);
    }

    // POST /api/jobs/{id}/save
    public function store(Request $request, int $id)
    {
        $user = $request->user();
        $job = Job::findOrFail($id);

        if ($user->savedJobs()->whereKey($job->id)->exists()) {
            return $this->ok(['saved' => true], 'Job already saved');
        }

        $limit = (int) Setting::get('free_saved_jobs_limit', 5);
        if (! $user->isPremium() && $user->savedJobs()->count() >= $limit) {
            return $this->fail("Free accounts can save up to {$limit} jobs. Upgrade to Premium for unlimited saved jobs.", 403);
        }

        $user->savedJobs()->attach($job->id);

        return $this->ok(['saved' => true], 'Job saved');
    }

    // DELETE /api/jobs/{id}/save
    public function destroy(Request $request, int $id)
    {
        $request->user()->savedJobs()->detach($id);

        return $this->ok(['saved' => false], 'Removed from saved jobs');
    }
}
