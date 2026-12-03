<?php

namespace App\Http\Controllers;

use App\Http\Resources\ApplicationResource;
use App\Models\Application;
use App\Models\Job;
use App\Models\UserNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ApplicationController extends Controller
{
    // POST /api/applications (seeker) { job_id, cover_letter? }
    public function store(Request $request)
    {
        $data = $request->validate([
            'job_id' => 'required|integer|exists:jobs,id',
            'cover_letter' => 'nullable|string|max:3000',
            'resume_link' => 'nullable|url|max:255',
            'feedback_contact' => 'sometimes|boolean',
        ]);
        $user = $request->user();
        $job = Job::with(['companyProfile', 'user'])->findOrFail($data['job_id']);

        if (! $job->acceptsApplications()) {
            return $this->fail('This job is no longer accepting applications.', 422);
        }
        if ($job->isEarlyAccess() && ! \App\Support\Premium::canSeeEarlyAccess($user)) {
            return $this->fail('This job is in Premium early access. Upgrade to apply now.', 403);
        }
        if (Application::where('job_id', $job->id)->where('user_id', $user->id)->exists()) {
            return $this->fail('You have already applied to this job.', 409);
        }
        if (! $user->resume()->exists() && empty($data['resume_link'])) {
            return $this->fail('Please upload your resume before applying.', 422, ['resume' => ['Upload a resume from your dashboard first.']]);
        }

        $application = DB::transaction(function () use ($job, $user, $data) {
            $application = Application::firstOrCreate(
                ['job_id' => $job->id, 'user_id' => $user->id],
                [
                    'cover_letter' => $data['cover_letter'] ?? null,
                    'resume_link' => $data['resume_link'] ?? null,
                    'status' => 'pending',
                ],
            );

            if ($application->wasRecentlyCreated) {
                if (array_key_exists('feedback_contact', $data)) {
                    $user->mergeNotificationPreferences(['feedback_contact' => (bool) $data['feedback_contact']]);
                }
                UserNotification::notify($job->user_id, "{$user->name} applied for {$job->title}", 'job', '/employer/applications');
            }

            return $application;
        });

        if (! $application->wasRecentlyCreated) {
            return $this->fail('You have already applied to this job.', 409);
        }
        $employer = $job->user;
        if ($employer && $employer->wantsEmail('new_applications')) {
            $application->setRelation('job', $job)->setRelation('user', $user);
            \App\Support\Defer::run(fn () => $employer->notify(new \App\Notifications\NewApplicationReceived($application)));
        }

        return $this->created(new ApplicationResource($application->load('job.companyProfile')), 'Application submitted successfully!');
    }

    // GET /api/seeker/applications?status=interview
    public function seekerApplications(Request $request)
    {
        $query = Application::where('user_id', $request->user()->id)->with('job.companyProfile')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return $this->paginated($query->paginate($this->perPage($request, 20, 100)), ApplicationResource::class);
    }

    // DELETE /api/applications/{id} (seeker withdraws)
    public function withdraw(Request $request, int $id)
    {
        $app = Application::where('user_id', $request->user()->id)->findOrFail($id);
        if (in_array($app->status, ['offer', 'hired'], true)) {
            return $this->fail('You cannot withdraw at this stage. Please contact the employer.', 422);
        }
        $app->delete();

        return $this->ok(null, 'Application withdrawn');
    }

    // GET /api/employer/applications?status=&job_id=&q=
    public function employerApplications(Request $request)
    {
        $user = $request->user();
        $query = Application::whereHas('job', fn ($q) => $q->where('user_id', $user->id))
            ->with(['job.companyProfile', 'user.resume', 'user.activeSubscription'])
            ->latest('id');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($jobId = $request->query('job_id')) {
            $query->where('job_id', (int) $jobId);
        }
        if ($q = trim((string) $request->query('q'))) {
            $query->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%"));
        }

        return $this->paginated($query->paginate($this->perPage($request, 20, 100)), ApplicationResource::class);
    }

    // PATCH /api/employer/applications/{id}/status { status, interview_at? }
    public function updateStatus(Request $request, int $id)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(array_keys(Application::STATUSES))],
            'interview_at' => 'required_if:status,interview|nullable|date|after:now',
            'employer_notes' => 'nullable|string|max:2000',
        ]);

        $application = Application::with(['job.companyProfile', 'user.resume'])->findOrFail($id);
        abort_unless($application->job && $application->job->user_id === $request->user()->id, 403, 'You cannot modify applications for other employers.');

        // Browsers send ISO-8601 in UTC; store it in the app timezone so it displays correctly.
        $interviewAt = $data['status'] === 'interview'
            ? \Illuminate\Support\Carbon::parse($data['interview_at'])->setTimezone(config('app.timezone'))
            : $application->interview_at;

        $application->fill(['status' => $data['status'], 'interview_at' => $interviewAt]);
        if (array_key_exists('employer_notes', $data)) {
            $application->employer_notes = $data['employer_notes'];
        }
        $application->save();

        $company = $application->job->companyProfile?->name ?? $application->job->company;
        $text = match ($data['status']) {
            'shortlisted' => "{$company} shortlisted you for {$application->job->title}.",
            'interview' => "{$company} scheduled an interview for {$application->job->title} on ".$application->interview_at->format('M j, g:i A').'.',
            'offer' => "Congratulations! {$company} made you an offer for {$application->job->title}.",
            'hired' => "You've been hired by {$company} for {$application->job->title}. Congratulations!",
            'rejected' => "Your application for {$application->job->title} at {$company} was not taken forward.",
            default => "Your application for {$application->job->title} is under review.",
        };
        UserNotification::notify($application->user_id, $text, 'job', '/seeker/applied');
        $seeker = $application->user;
        if ($seeker && $seeker->wantsEmail('application_updates')) {
            \App\Support\Defer::run(fn () => $seeker->notify(new \App\Notifications\ApplicationStatusChanged($application, $text)));
        }

        return $this->ok(new ApplicationResource($application), 'Marked as '.$application->statusLabel());
    }

    // GET /api/employer/applications/{id}/resume — download the applicant's resume file
    public function downloadResume(Request $request, int $id)
    {
        $application = Application::with(['job', 'user.resume'])->findOrFail($id);
        $viewer = $request->user();
        abort_unless($viewer->isAdmin() || $application->job?->user_id === $viewer->id, 403);

        $resume = $application->user?->resume;
        if (! $resume || ! Storage::disk('local')->exists($resume->file_path)) {
            return $this->fail('This candidate has not uploaded a resume.', 404);
        }

        return Storage::disk('local')->download($resume->file_path, $resume->file_name);
    }
}
