<?php

namespace App\Http\Controllers;

use App\Http\Resources\JobResource;
use App\Models\Company;
use App\Models\Job;
use App\Models\Report;
use App\Models\Setting;
use App\Models\User;
use App\Models\UserNotification;
use App\Support\Personalize;
use App\Support\Viewer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class JobController extends Controller
{
    /**
     * GET /api/jobs — public job search.
     * Query: q|search, location (use "Remote" for remote jobs), type (comma list), experience, category,
     *        remote=1, featured=1, company_id, sort=relevance|recent|salary, page, per_page
     */
    public function index(Request $request)
    {
        $viewer = Viewer::user();
        $query = Job::visibleTo($viewer)->with('companyProfile');

        $term = trim((string) ($request->query('q') ?? $request->query('search', '')));
        if ($term !== '') {
            if (strcasecmp($term, 'remote') === 0) {
                $query->where('remote', true);
            } else {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $term).'%';
                $query->where(function ($q) use ($like) {
                    $q->where('title', 'like', $like)
                        ->orWhere('company', 'like', $like)
                        ->orWhere('category', 'like', $like)
                        ->orWhere('type', 'like', $like)
                        ->orWhere('experience', 'like', $like)
                        ->orWhere('description', 'like', $like)
                        ->orWhereHas('companyProfile', fn ($c) => $c->where('name', 'like', $like));
                });
            }
        }

        if ($locations = $this->listParam($request, 'location')) {
            $query->where(function ($q) use ($locations) {
                foreach ($locations as $loc) {
                    strcasecmp($loc, 'remote') === 0
                        ? $q->orWhere('remote', true)
                        : $q->orWhere('location', 'like', '%'.$loc.'%');
                }
            });
        }
        if ($types = $this->listParam($request, 'type')) {
            $query->whereIn('type', $types);
        }
        if ($exp = $this->listParam($request, 'experience')) {
            $query->where(function ($q) use ($exp) {
                foreach ($exp as $e) {
                    $q->orWhere('experience', 'like', '%'.$e.'%');
                }
            });
        }
        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }
        if ($request->boolean('remote')) {
            $query->where('remote', true);
        }
        if ($request->boolean('featured')) {
            $query->where(fn ($q) => $q->where('featured', true)->orWhereHas('companyProfile', fn ($c) => $c->where('verified', true)));
        }
        if ($companyId = $request->query('company_id')) {
            $query->where('company_id', (int) $companyId);
        }

        // Advanced filters (Premium): minimum salary, posted within N days, verified employers only.
        $advancedRequested = $request->filled('salary_min') || $request->filled('posted_within') || $request->boolean('verified_only');
        $advancedAllowed = \App\Support\Premium::canUseAdvancedFilters($viewer);
        if ($advancedRequested && $advancedAllowed) {
            if ($min = (int) $request->query('salary_min')) {
                $query->where('salary_min', '>=', $min);
            }
            if ($days = (int) $request->query('posted_within')) {
                $query->where('jobs.created_at', '>=', now()->subDays(min($days, 90)));
            }
            if ($request->boolean('verified_only')) {
                $query->whereHas('companyProfile', fn ($c) => $c->where('verified', true));
            }
        }

        match ($request->query('sort', 'relevance')) {
            'recent' => $query->latest('id'),
            'salary' => $query->orderByRaw('salary_min IS NULL')->orderByDesc('salary_min')->latest('id'),
            default => $query->orderByDesc('featured')->latest('id'),
        };

        $jobs = $query->paginate($this->perPage($request, 12));
        Personalize::jobs($request, $jobs->pluck('id'));

        return $this->paginated($jobs, JobResource::class, [
            'advanced_filters' => $advancedAllowed,
            'advanced_filters_ignored' => $advancedRequested && ! $advancedAllowed,
        ]);
    }

    // GET /api/jobs/{id} — includes similar jobs
    public function show(Request $request, int $id)
    {
        $job = Job::with(['companyProfile', 'user'])->findOrFail($id);
        $viewer = Viewer::user();
        $isOwner = $viewer && ($viewer->id === $job->user_id || $viewer->isAdmin());

        if (! $isOwner && ($job->status === 'removed' || $job->moderation_status !== 'approved')) {
            return $this->fail('This job is no longer available', 404);
        }
        if (! $isOwner && $job->isEarlyAccess() && ! \App\Support\Premium::canSeeEarlyAccess($viewer)) {
            return response()->json([
                'success' => false,
                'code' => 'early_access',
                'message' => 'This job is in Premium early access. It opens to everyone on '
                    .$job->created_at->copy()->addHours(\App\Support\Premium::earlyAccessHours())->format('j M, g:i A').'.',
            ], 403);
        }
        if (! $isOwner) {
            Job::whereKey($job->id)->increment('views');
        }

        $similar = Job::visibleTo($viewer)->with('companyProfile')
            ->where('id', '!=', $job->id)
            ->where(fn ($q) => $q->where('category', $job->category)->orWhere('type', $job->type))
            ->orderByDesc('featured')->latest('id')->limit(3)->get();

        Personalize::jobs($request, $similar->pluck('id')->push($job->id));

        $company = $job->companyProfile;

        return $this->ok([
            'job' => new JobResource($job),
            'company' => $company ? [
                'id' => $company->id,
                'name' => $company->name,
                'industry' => $company->industry,
                'about' => $company->about,
                'logo_url' => $company->logo_url,
                'verified' => (bool) $company->verified,
                'openJobs' => $company->jobs()->published()->count(),
                'is_following' => $viewer ? $company->followers()->whereKey($viewer->id)->exists() : false,
            ] : null,
            'similar' => JobResource::collection($similar),
            'is_closed' => ! $job->acceptsApplications(),
        ]);
    }

    // GET /api/employer/jobs — the signed-in employer's own posts
    public function employerIndex(Request $request)
    {
        $query = Job::where('user_id', $request->user()->id)
            ->with('companyProfile')
            ->withCount('applications')
            ->latest('id');

        if ($status = $request->query('status')) {
            $query->where('status', strtolower($status));
        }

        return $this->paginated($query->paginate($this->perPage($request, 20, 100)), JobResource::class);
    }

    // POST /api/jobs (employer)
    public function store(Request $request)
    {
        $user = $request->user();
        $company = $user->company;
        if (! $company) {
            return $this->fail('Please complete your company profile before posting jobs.', 422);
        }
        if ($company->status === 'suspended') {
            return $this->fail('Your company account is suspended. Please contact support.', 403);
        }

        $data = $this->validated($request);

        // Plan limit: employers without an active paid plan get a limited number of live jobs.
        $sub = $user->activeSubscription()->with('plan')->first();
        $limit = $sub ? $sub->plan->job_limit : (int) Setting::get('free_employer_job_limit', 3);
        if ($limit !== null && Job::where('user_id', $user->id)->where('status', 'live')->count() >= $limit) {
            return $this->fail("Your current plan allows {$limit} live job posts. Pause or close a job, or upgrade your plan.", 403);
        }

        $needsReview = ! Setting::get('auto_approve') || (Setting::get('require_verification') && ! $company->verified);

        return $this->createJob($data, $company, $needsReview);
    }

    public function managementShow(Request $request, int $id)
    {
        $job = $this->manageableJob($request, $id);

        return $this->ok(new JobResource($job->load(['companyProfile', 'user'])->loadCount('applications')));
    }

    public function storeForEmployer(Request $request)
    {
        $request->validate(['company_id' => 'required|integer']);
        $data = $this->validated($request);
        $company = Company::where('status', 'active')
            ->whereHas('user', fn ($query) => $query->where('role', User::ROLE_EMPLOYER)->where('is_active', true))
            ->find($request->integer('company_id'));

        if (! $company) {
            return $this->fail('Choose an active employer company.', 422, ['company_id' => ['Choose an active employer company.']]);
        }

        return $this->createJob($data, $company, false);
    }

    private function createJob(array $data, Company $company, bool $needsReview)
    {
        $job = DB::transaction(function () use ($data, $company, $needsReview) {
            $job = Job::create(array_merge($data, [
                'user_id' => $company->user_id,
                'company_id' => $company->id,
                'company' => $company->name,
                'status' => 'live',
                'moderation_status' => $needsReview ? 'pending' : 'approved',
            ]));

            if ($needsReview) {
                Report::create(['reportable_type' => 'job', 'reportable_id' => $job->id, 'reason' => 'Routine review']);
            } else {
                $this->notifyFollowers($job, $company);
                \App\Support\JobAlerts::sendPriority($job);
            }

            return $job;
        });

        $message = $needsReview ? 'Job submitted — it will go live after a quick review by our team.' : 'Job posted successfully';

        return $this->created(new JobResource($job->load('companyProfile')->loadCount('applications')), $message);
    }

    // PUT /api/jobs/{id} (owner)
    public function update(Request $request, int $id)
    {
        $job = $this->manageableJob($request, $id);
        $job->update($this->validated($request, true));

        return $this->ok(new JobResource($job->load('companyProfile')->loadCount('applications')), 'Job updated');
    }

    // PATCH /api/jobs/{id}/status (owner) { status: live|paused|closed }
    public function updateStatus(Request $request, int $id)
    {
        $job = $this->manageableJob($request, $id);
        $request->validate(['status' => 'required|in:live,paused,closed']);

        if ($job->status === 'removed') {
            return $this->fail('This job was removed by a moderator and cannot be changed.', 403);
        }

        if ($request->status === 'live' && $job->status !== 'live') {
            $user = $request->user();
            $sub = $user->activeSubscription()->with('plan')->first();
            $limit = $sub ? $sub->plan->job_limit : (int) Setting::get('free_employer_job_limit', 3);
            if ($limit !== null && Job::where('user_id', $user->id)->where('status', 'live')->count() >= $limit) {
                return $this->fail("Your current plan allows {$limit} live job posts.", 403);
            }
        }

        $job->update(['status' => $request->status]);

        return $this->ok(new JobResource($job->load('companyProfile')->loadCount('applications')), 'Job status updated');
    }

    // DELETE /api/jobs/{id} (owner)
    public function destroy(Request $request, int $id)
    {
        $job = $this->manageableJob($request, $id);
        DB::transaction(function () use ($job) {
            $job->delete();
            Report::where('reportable_type', 'job')->where('reportable_id', $job->id)->delete();
        });

        return $this->ok(null, 'Job deleted');
    }

    // POST /api/jobs/{id}/report (any signed-in user)
    public function report(Request $request, int $id)
    {
        $job = Job::findOrFail($id);
        $data = $request->validate(['reason' => 'nullable|string|max:255']);

        Report::firstOrCreate(
            ['reportable_type' => 'job', 'reportable_id' => $job->id, 'user_id' => $request->user()->id, 'status' => 'pending'],
            ['reason' => $data['reason'] ?? 'Reported by a user']
        );

        return $this->ok(null, 'Thanks — our team will review this job within 24 hours.');
    }

    private function manageableJob(Request $request, int $id): Job
    {
        $job = Job::findOrFail($id);
        $user = $request->user();
        abort_unless($job->user_id === $user->id || $user->role === User::ROLE_SUPER_ADMIN, 403, 'You can only manage your own job posts.');

        return $job;
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes|required' : 'required';

        return $request->validate([
            'title' => "$req|string|max:150",
            'description' => "$req|string|max:10000",
            'location' => "$req|string|max:120",
            'type' => [$partial ? 'sometimes' : 'required', Rule::in(Job::TYPES)],
            'salary' => 'nullable|string|max:60',
            'experience' => 'nullable|string|max:50',
            'category' => 'nullable|string|max:60',
            'remote' => 'sometimes|boolean',
            'skills' => 'sometimes|array|max:30',
            'skills.*' => 'string|max:50',
            'responsibilities' => 'sometimes|array|max:20',
            'responsibilities.*' => 'string|max:300',
            'requirements' => 'sometimes|array|max:20',
            'requirements.*' => 'string|max:300',
            'benefits' => 'sometimes|array|max:20',
            'benefits.*' => 'string|max:300',
            'expires_at' => 'nullable|date|after:today',
        ]);
    }

    private function notifyFollowers(Job $job, $company): void
    {
        $company->followers()->select('users.id')->chunkById(500, function ($followers) use ($job, $company) {
            foreach ($followers as $f) {
                UserNotification::notify($f->id, "{$company->name} posted a new job: {$job->title}", 'job', "/jobs/{$job->id}");
            }
        }, 'users.id', 'id');
    }

    /** Accepts ?type=A,B or ?type[]=A&type[]=B */
    private function listParam(Request $request, string $key): array
    {
        $v = $request->query($key);
        if ($v === null || $v === '') {
            return [];
        }
        $items = is_array($v) ? $v : explode(',', $v);

        return array_values(array_filter(array_map('trim', $items), fn ($x) => $x !== ''));
    }
}
