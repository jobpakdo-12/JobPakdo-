<?php

namespace App\Http\Controllers;

use App\Http\Resources\JobResource;
use App\Models\Application;
use App\Models\Company;
use App\Models\Contact;
use App\Models\Job;
use App\Models\Plan;
use App\Models\Post;
use App\Models\Report;
use App\Models\Setting;
use App\Models\Subscription;
use App\Models\User;
use App\Models\UserNotification;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    // GET /api/admin/dashboard
    public function dashboard()
    {
        $months = $this->lastMonths(6);
        $revenue = $this->revenueByMonth($months);

        return $this->ok([
            'stats' => [
                'total_users' => User::whereNotIn('role', User::ADMIN_ROLES)->count(),
                'users_today' => User::whereNotIn('role', User::ADMIN_ROLES)->whereDate('created_at', today())->count(),
                'active_employers' => Company::active()->count(),
                'employers_today' => Company::whereDate('created_at', today())->count(),
                'live_jobs' => Job::published()->count(),
                'jobs_today' => Job::whereDate('created_at', today())->count(),
                'revenue_mtd' => (int) Subscription::whereIn('status', ['active', 'expired'])->where('starts_at', '>=', now()->startOfMonth())->sum('amount'),
                'pending_reviews' => Report::where('status', 'pending')->count(),
                'pending_plan_requests' => Subscription::where('status', 'pending')->where('gateway', 'manual')->count(),
            ],
            'revenue_chart' => $revenue,
            'moderation_queue' => $this->queueItems(3),
            'recent_signups' => User::whereNotIn('role', User::ADMIN_ROLES)->with('company')->latest('id')->limit(6)->get()->map(fn ($u) => $this->presentUser($u)),
        ]);
    }

    // GET /api/admin/users?role=seeker&q=&status=active|suspended
    public function users(Request $request)
    {
        $query = User::where('role', $request->query('role', 'seeker'))->latest('id');
        if ($request->boolean('feedback_leads')) {
            $query->where('role', User::ROLE_SEEKER)->where('is_active', true)
                ->whereNotNull('email_verified_at')->where('notification_prefs->feedback_contact', true)
                ->whereHas('applications');
        }
        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($w) => $w->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%"));
        }
        if ($status = $request->query('status')) {
            $query->where('is_active', $status === 'active');
        }

        return $this->paginated($query->with('company')->paginate($this->perPage($request, 25, 100))->through(fn ($u) => $this->presentUser($u)));
    }

    // PATCH /api/admin/users/{id}/status { is_active }
    public function toggleUserStatus(Request $request, int $id)
    {
        $user = User::findOrFail($id);
        if ($user->isAdmin()) {
            return $this->fail('Admin accounts cannot be suspended here.', 422);
        }
        $active = $request->has('is_active') ? $request->boolean('is_active') : ! $user->is_active;
        $user->update(['is_active' => $active]);
        if (! $active) {
            $user->tokens()->delete();
        }
        $user->company?->update(['status' => $active ? 'active' : 'suspended']);

        return $this->ok($this->presentUser($user->load('company')), $active ? "{$user->name} reactivated" : "{$user->name} suspended");
    }

    // GET /api/admin/employers?q=&status=verified|unverified|suspended
    public function employers(Request $request)
    {
        $query = Company::with('user')->withCount(['jobs as open_jobs_count' => fn ($q) => $q->published()])->latest('id');
        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($w) => $w->where('name', 'like', "%{$q}%")->orWhereHas('user', fn ($u) => $u->where('email', 'like', "%{$q}%")));
        }
        match ($request->query('status')) {
            'active' => $query->where('status', 'active')->whereHas('user', fn ($u) => $u->where('role', User::ROLE_EMPLOYER)->where('is_active', true)),
            'verified' => $query->where('verified', true)->where('status', 'active'),
            'unverified' => $query->where('verified', false)->where('status', 'active'),
            'suspended' => $query->where('status', 'suspended'),
            default => null,
        };

        return $this->paginated($query->paginate($this->perPage($request, 25, 100))->through(fn ($c) => $this->presentCompany($c)));
    }

    // PATCH /api/admin/employers/{id}/verify { verified }
    public function verifyEmployer(Request $request, int $id)
    {
        $company = Company::with('user')->findOrFail($id);
        $verified = $request->has('verified') ? $request->boolean('verified') : true;
        $company->update(['verified' => $verified, 'status' => 'active']);
        $company->user?->update(['is_active' => true]);

        if ($verified) {
            // Release jobs that were waiting on verification.
            Job::where('company_id', $company->id)->where('moderation_status', 'pending')->update(['moderation_status' => 'approved']);
            Report::where('reportable_type', 'job')->where('status', 'pending')->where('reason', 'Routine review')
                ->whereIn('reportable_id', Job::where('company_id', $company->id)->pluck('id'))
                ->update(['status' => 'approved', 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);
            UserNotification::notify($company->user_id, "{$company->name} is now a Verified employer on JobPakdo.", 'system', '/employer/company');
        }

        return $this->ok($this->presentCompany($company->loadCount(['jobs as open_jobs_count' => fn ($q) => $q->published()])), $verified ? 'Employer verified' : 'Verification removed');
    }

    // PATCH /api/admin/employers/{id}/suspend { suspended }
    public function suspendEmployer(Request $request, int $id)
    {
        $company = Company::with('user')->findOrFail($id);
        $suspend = $request->has('suspended') ? $request->boolean('suspended') : true;

        DB::transaction(function () use ($company, $suspend) {
            $company->update(['status' => $suspend ? 'suspended' : 'active']);
            $company->user?->update(['is_active' => ! $suspend]);
            if ($suspend) {
                $company->user?->tokens()->delete();
                Job::where('company_id', $company->id)->where('status', 'live')->update(['status' => 'paused']);
            }
        });

        return $this->ok($this->presentCompany($company->loadCount(['jobs as open_jobs_count' => fn ($q) => $q->published()])), $suspend ? 'Employer suspended' : 'Employer reactivated');
    }

    // GET /api/admin/jobs?status=live|removed|pending&q=
    public function jobs(Request $request)
    {
        $query = Job::with('companyProfile')->withCount('applications')->latest('id');
        match ($request->query('status')) {
            'live' => $query->where('status', 'live')->where('moderation_status', 'approved'),
            'pending' => $query->where('moderation_status', 'pending'),
            'removed' => $query->where(fn ($q) => $q->where('status', 'removed')->orWhere('moderation_status', 'rejected')),
            'paused', 'closed' => $query->where('status', $request->query('status')),
            default => null,
        };
        if ($q = trim((string) $request->query('q'))) {
            $query->where(fn ($w) => $w->where('title', 'like', "%{$q}%")->orWhere('company', 'like', "%{$q}%"));
        }

        return $this->paginated($query->paginate($this->perPage($request, 25, 100)), JobResource::class);
    }

    // PATCH /api/admin/jobs/{id}/feature { featured }
    public function featureJob(Request $request, int $id)
    {
        $job = Job::findOrFail($id);
        $job->update(['featured' => $request->has('featured') ? $request->boolean('featured') : ! $job->featured]);

        return $this->ok(new JobResource($job->load('companyProfile')->loadCount('applications')), $job->featured ? 'Job featured' : 'Job unfeatured');
    }

    // PATCH /api/admin/jobs/{id}/remove — soft-remove (keeps applications for audit)
    public function removeJob(Request $request, int $id)
    {
        $job = Job::findOrFail($id);
        $job->update(['status' => 'removed']);
        UserNotification::notify($job->user_id, "Your job post \"{$job->title}\" was removed by a moderator.", 'system', '/employer/jobs');

        return $this->ok(new JobResource($job->load('companyProfile')->loadCount('applications')), 'Job post removed by admin');
    }

    // PATCH /api/admin/jobs/{id}/restore
    public function restoreJob(int $id)
    {
        $job = Job::findOrFail($id);
        $job->update(['status' => 'live', 'moderation_status' => 'approved']);

        return $this->ok(new JobResource($job->load('companyProfile')->loadCount('applications')), 'Job restored');
    }

    // GET /api/admin/moderation
    public function moderation()
    {
        return $this->ok([
            'auto_approve' => (bool) Setting::get('auto_approve'),
            'items' => $this->queueItems(200),
        ]);
    }

    // PATCH /api/admin/moderation/{reportId} { action: approve|reject }
    public function moderate(Request $request, int $id)
    {
        $request->validate(['action' => 'required|in:approve,reject']);
        $report = Report::where('status', 'pending')->findOrFail($id);
        $this->applyDecision($report, $request->action, $request->user()->id);

        return $this->ok(null, $request->action === 'approve' ? 'Content approved' : 'Content rejected');
    }

    // POST /api/admin/moderation/bulk-approve — approves every "Routine review" item
    public function bulkApprove(Request $request)
    {
        $reports = Report::where('status', 'pending')->where('reason', 'Routine review')->get();
        foreach ($reports as $r) {
            $this->applyDecision($r, 'approve', $request->user()->id);
        }

        return $this->ok(['count' => $reports->count()], "{$reports->count()} routine items approved");
    }

    // GET /api/admin/subscriptions?plan=premium|employer&status=
    public function subscriptions(Request $request)
    {
        // Abandoned online checkouts (unpaid Razorpay orders) are not shown.
        $query = Subscription::with(['user', 'plan'])->where(fn ($q) => $q->where('gateway', 'manual')->orWhereNotNull('paid_at'))->latest('id');
        if ($plan = $request->query('plan')) {
            $query->whereHas('plan', fn ($q) => $q->where('slug', $plan));
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $active = Subscription::where('status', 'active')->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()));
        $mrr = (clone $active)->get(['amount', 'billing_cycle'])->sum(fn ($s) => $s->billing_cycle === 'yearly' ? $s->amount / 12 : $s->amount);
        $ended = Subscription::whereIn('status', ['active', 'expired', 'cancelled'])->where('ends_at', '<', now())->count();
        $renewed = Subscription::where('status', 'active')->whereIn('user_id', Subscription::where('ends_at', '<', now())->pluck('user_id'))->count();

        return $this->paginated(
            $query->paginate($this->perPage($request, 25, 100))->through(fn ($s) => [
                'id' => $s->id,
                'invoice_no' => $s->invoice_no,
                'user' => $s->user?->name,
                'user_id' => $s->user_id,
                'email' => $s->user?->email,
                'plan' => $s->plan?->name,
                'amount' => '₹'.number_format($s->amount).($s->billing_cycle === 'yearly' ? '/yr' : '/mo'),
                'requested' => $s->created_at?->format('M j, Y'),
                'expiry' => $s->ends_at?->format('M j, Y') ?? '—',
                'status' => ucfirst($s->status === 'active' && $s->ends_at?->isPast() ? 'expired' : $s->status),
                'status_key' => $s->status,
                'gateway' => $s->gateway === 'razorpay' ? 'Razorpay' : 'Manual',
                'payment_ref' => $s->gateway_payment_id,
            ]),
            null,
            ['stats' => [
                'active' => (clone $active)->count(),
                'mrr' => (int) round($mrr),
                'pending' => Subscription::where('status', 'pending')->where('gateway', 'manual')->count(),
                'renewal_rate' => $ended ? (int) round(min(1, $renewed / $ended) * 100) : null,
            ]]
        );
    }

    // PATCH /api/admin/subscriptions/{id} { action: activate|cancel }
    public function updateSubscription(Request $request, int $id)
    {
        $request->validate(['action' => 'required|in:activate,cancel', 'admin_note' => 'nullable|string|max:500']);
        $sub = Subscription::with(['plan', 'user'])->findOrFail($id);

        if ($request->action === 'activate') {
            // Only one active plan per user.
            Subscription::where('user_id', $sub->user_id)->where('status', 'active')->where('id', '!=', $sub->id)->update(['status' => 'cancelled']);
            $sub->forceFill(['paid_at' => $sub->paid_at ?? now()])->save();
            $sub->activate();
            UserNotification::notify($sub->user_id, "Your {$sub->plan->name} plan is now active until {$sub->ends_at->format('M j, Y')}.", 'premium', "/invoice/{$sub->id}");
            $owner = $sub->user;
            \App\Support\Defer::run(fn () => $owner?->notify(new \App\Notifications\PlanActivated($sub)));
        } else {
            $sub->update(['status' => 'cancelled']);
        }
        if ($request->filled('admin_note')) {
            $sub->update(['admin_note' => $request->admin_note]);
        }

        return $this->ok(['id' => $sub->id, 'status' => ucfirst($sub->status)], $request->action === 'activate' ? 'Subscription activated' : 'Subscription cancelled');
    }

    // POST /api/admin/subscriptions { user_id, plan, billing_cycle } — grant a plan directly
    public function grantSubscription(Request $request)
    {
        $data = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'plan' => 'required|exists:plans,slug',
            'billing_cycle' => 'sometimes|in:monthly,yearly',
        ]);
        $plan = Plan::where('slug', $data['plan'])->firstOrFail();
        $cycle = $data['billing_cycle'] ?? 'monthly';
        Subscription::where('user_id', $data['user_id'])->whereIn('status', ['active', 'pending'])->update(['status' => 'cancelled']);
        $sub = Subscription::create([
            'user_id' => $data['user_id'], 'plan_id' => $plan->id, 'billing_cycle' => $cycle,
            'amount' => $amt = ($cycle === 'yearly' ? $plan->price_yearly : $plan->price_monthly),
            'tax_amount' => SubscriptionController::gstPart($amt),
            'paid_at' => now(),
        ]);
        $sub->activate();

        return $this->created(['id' => $sub->id], "{$plan->name} plan granted");
    }

    // GET /api/admin/reports — platform analytics
    public function reports()
    {
        $months = $this->lastMonths(6);
        $growth = $months->map(fn ($m) => [
            'm' => $m->format('M'),
            'users' => User::whereNotIn('role', User::ADMIN_ROLES)->where('created_at', '<', $m->copy()->endOfMonth())->count(),
        ]);

        $totalJobs = max(1, Job::count());
        $categories = Job::selectRaw("COALESCE(NULLIF(category, ''), 'Other') as cat, count(*) as total")
            ->groupBy('cat')->orderByDesc('total')->limit(6)->get()
            ->map(fn ($r) => ['name' => $r->cat, 'percent' => (int) round($r->total / $totalJobs * 100)]);

        $bySource = Subscription::whereIn('subscriptions.status', ['active', 'expired'])
            ->join('plans', 'plans.id', '=', 'subscriptions.plan_id')
            ->selectRaw('plans.name as source, SUM(subscriptions.amount) as total')
            ->groupBy('plans.name')->get()->map(fn ($r) => ['source' => $r->source, 'amount' => (int) $r->total]);

        $thisMonth = User::whereNotIn('role', User::ADMIN_ROLES)->where('created_at', '>=', now()->startOfMonth())->count();
        $lastMonth = User::whereNotIn('role', User::ADMIN_ROLES)->whereBetween('created_at', [now()->subMonthNoOverflow()->startOfMonth(), now()->startOfMonth()])->count();

        return $this->ok([
            'stats' => [
                'total_users' => User::whereNotIn('role', User::ADMIN_ROLES)->count(),
                'users_this_month' => $thisMonth,
                'users_last_month' => $lastMonth,
                'jobs_posted' => Job::count(),
                'jobs_this_month' => Job::where('created_at', '>=', now()->startOfMonth())->count(),
                'applications' => Application::count(),
                'applications_this_month' => Application::where('created_at', '>=', now()->startOfMonth())->count(),
                'posts' => Post::count(),
                'hires' => Application::where('status', 'hired')->count(),
            ],
            'user_growth' => $growth,
            'top_categories' => $categories,
            'revenue_by_source' => $bySource,
        ]);
    }

    // GET /api/admin/settings
    public function settings()
    {
        $plans = Plan::orderBy('sort_order')->get();

        return $this->ok([
            'settings' => Setting::all_(),
            'plans' => $plans->map(fn ($p) => SubscriptionController::presentPlan($p)),
        ]);
    }

    // PUT /api/admin/settings
    public function updateSettings(Request $request)
    {
        $data = $request->validate([
            'auto_approve' => 'sometimes|boolean',
            'require_verification' => 'sometimes|boolean',
            'adsense_enabled' => 'sometimes|boolean',
            'maintenance_mode' => 'sometimes|boolean',
            'support_email' => 'sometimes|nullable|email',
            'free_employer_job_limit' => 'sometimes|integer|min:0|max:1000',
            'free_saved_jobs_limit' => 'sometimes|integer|min:0|max:1000',
            'require_email_verification' => 'sometimes|boolean',
            'premium_early_access_hours' => 'sometimes|integer|min:0|max:168',
            'adsense_client' => ['sometimes', 'nullable', 'string', 'max:40', 'regex:/^(ca-pub-\d{10,20})?$/'],
            'adsense_slot' => ['sometimes', 'nullable', 'string', 'max:20', 'regex:/^\d*$/'],
            'ga_measurement_id' => ['sometimes', 'nullable', 'string', 'max:20', 'regex:/^(G-[A-Z0-9]{4,15})?$/'],
            'gst_percent' => 'sometimes|integer|min:0|max:28',
            'gstin' => ['sometimes', 'nullable', 'string', 'max:15', 'regex:/^([0-9]{2}[A-Z0-9]{13})?$/'],
            'company_legal_name' => 'sometimes|nullable|string|max:150',
            'company_address' => 'sometimes|nullable|string|max:300',
            'support_phone' => 'sometimes|nullable|string|max:30',
            'grievance_officer_name' => 'sometimes|nullable|string|max:100',
            'grievance_officer_email' => 'sometimes|nullable|email',
            'careers_email' => 'sometimes|nullable|email',
            'careers_company_id' => 'sometimes|nullable|integer|exists:companies,id',
            'social_linkedin' => 'sometimes|nullable|url|max:200',
            'social_twitter' => 'sometimes|nullable|url|max:200',
            'social_instagram' => 'sometimes|nullable|url|max:200',
            'social_facebook' => 'sometimes|nullable|url|max:200',
            'social_youtube' => 'sometimes|nullable|url|max:200',
            'legal_updated_at' => 'sometimes|nullable|date',
            'plans' => 'sometimes|array',
            'plans.*.slug' => 'required|exists:plans,slug',
            'plans.*.price_monthly' => 'sometimes|integer|min:0',
            'plans.*.price_yearly' => 'sometimes|integer|min:0',
        ]);

        foreach ($data['plans'] ?? [] as $p) {
            Plan::where('slug', $p['slug'])->update(array_intersect_key($p, array_flip(['price_monthly', 'price_yearly'])));
        }
        unset($data['plans']);
        Setting::put($data);
        Cache::forget('public_stats');

        return $this->settings()->setStatusCode(200);
    }

    // GET /api/admin/contacts — messages from the Contact page
    public function contacts(Request $request)
    {
        $page = Contact::latest('id')->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->paginate($this->perPage($request, 25, 100));

        return $this->paginated($page->through(fn ($c) => [
            'id' => $c->id, 'name' => $c->name, 'email' => $c->email, 'topic' => ucfirst((string) ($c->topic ?: 'general')),
            'subject' => $c->subject, 'message' => $c->message, 'date' => $c->created_at?->format('M j, Y'),
            'status' => ucfirst($c->status ?: 'new'),
        ]));
    }

    // PATCH /api/admin/contacts/{id} { status: new|resolved }
    public function updateContact(Request $request, int $id)
    {
        $request->validate(['status' => 'required|in:new,resolved']);
        Contact::findOrFail($id)->update(['status' => $request->status]);

        return $this->ok(null, 'Message updated');
    }

    // ---------------------------------------------------------------------

    private function queueItems(int $limit)
    {
        return Report::where('status', 'pending')->latest('id')->limit($limit)->get()->map(function (Report $r) {
            $target = $r->target();
            if (! $target) {
                $r->update(['status' => 'rejected', 'reviewed_at' => now()]);

                return null;
            }

            return [
                'id' => $r->id,
                'type' => $r->reportable_type === 'job' ? 'Job Post' : 'Feed Post',
                'target_id' => $target->id,
                'title' => $r->reportable_type === 'job' ? $target->title : '"'.\Illuminate\Support\Str::limit($target->text, 90).'"',
                'by' => $r->reportable_type === 'job' ? ($target->company ?: $target->user?->name) : ($target->user?->name ?? 'Unknown'),
                'flag' => $r->reason,
                'link' => $r->reportable_type === 'job' ? "/jobs/{$target->id}" : null,
                'reported' => $r->created_at?->diffForHumans(),
            ];
        })->filter()->values();
    }

    private function applyDecision(Report $report, string $action, int $adminId): void
    {
        DB::transaction(function () use ($report, $action, $adminId) {
            $target = $report->target();
            if ($target instanceof Job) {
                if ($action === 'approve') {
                    $target->update(['moderation_status' => 'approved']);
                    \App\Support\JobAlerts::sendPriority($target->fresh());
                } else {
                    $target->update(['moderation_status' => 'rejected', 'status' => 'removed']);
                    UserNotification::notify($target->user_id, "Your job post \"{$target->title}\" did not pass moderation.", 'system', '/employer/jobs');
                }
            } elseif ($target instanceof Post && $action === 'reject') {
                $target->update(['status' => 'removed']);
            }

            // Close every pending report on the same item.
            Report::where('reportable_type', $report->reportable_type)->where('reportable_id', $report->reportable_id)
                ->where('status', 'pending')
                ->update(['status' => $action === 'approve' ? 'approved' : 'rejected', 'reviewed_by' => $adminId, 'reviewed_at' => now()]);
        });
    }

    private function presentUser(User $u): array
    {
        return [
            'id' => $u->id,
            'name' => $u->isEmployer() && $u->company ? $u->company->name : $u->name,
            'contact_name' => $u->name,
            'email' => $u->email,
            'phone' => $u->phone,
            'role' => $u->role,
            'type' => $u->isEmployer() ? 'Employer' : 'Job Seeker',
            'joined' => $u->created_at?->format('M j'),
            'status' => ! $u->is_active ? 'Suspended' : ($u->isEmployer() && $u->company?->verified ? 'Verified' : 'Active'),
            'is_active' => (bool) $u->is_active,
        ];
    }

    private function presentCompany(Company $c): array
    {
        return [
            'id' => $c->id,
            'name' => $c->name,
            'email' => $c->user?->email,
            'contact' => $c->user?->name,
            'industry' => $c->industry,
            'jobs' => (int) ($c->open_jobs_count ?? 0),
            'joined' => $c->created_at?->format('M j, Y'),
            'status' => $c->status === 'suspended' ? 'Suspended' : ($c->verified ? 'Verified' : 'Under Review'),
            'verified' => (bool) $c->verified,
        ];
    }

    private function lastMonths(int $n)
    {
        return collect(CarbonPeriod::create(now()->startOfMonth()->subMonthsNoOverflow($n - 1), '1 month', now()->startOfMonth()));
    }

    private function revenueByMonth($months)
    {
        $subs = Subscription::whereIn('status', ['active', 'expired', 'cancelled'])->whereNotNull('starts_at')
            ->where('starts_at', '>=', $months->first())->get(['amount', 'starts_at']);

        return $months->map(fn ($m) => [
            'm' => $m->format('M'),
            'r' => (int) $subs->filter(fn ($s) => $s->starts_at->isSameMonth($m))->sum('amount'),
        ])->values();
    }
}
