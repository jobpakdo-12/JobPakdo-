<?php

namespace Tests\Feature;

use App\Models\Setting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class HiringFlowTest extends ApiTestCase
{
    public function test_full_hiring_flow(): void
    {
        Storage::fake('local');
        Setting::put(['premium_early_access_hours' => 0]); // early access is covered in LaunchFeaturesTest
        $employer = $this->employer();
        $seeker = $this->seeker();

        // Employer posts a job
        $jobId = $this->as($employer)->postJson('/api/jobs', [
            'title' => 'React Dev', 'description' => 'Build UI', 'location' => 'Pune', 'type' => 'Full-time',
            'salary' => '₹10L – ₹15L', 'skills' => ['React'], 'remote' => true,
        ])->assertCreated()->assertJsonPath('data.status', 'Live')->json('data.id');

        // Public search finds it with filters
        $this->getJson('/api/jobs?q=react&type=Full-time&location=Remote')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("/api/jobs/{$jobId}")->assertOk()->assertJsonPath('data.job.title', 'React Dev');

        // Seeker must upload a resume before applying
        $this->as($seeker)->postJson('/api/applications', ['job_id' => $jobId])->assertStatus(422);
        $this->postJson('/api/resume', ['resume' => UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf')])->assertCreated();
        $this->postJson('/api/applications', ['job_id' => $jobId])->assertCreated();
        $this->postJson('/api/applications', ['job_id' => $jobId])->assertStatus(409);
        $this->getJson("/api/jobs/{$jobId}")->assertJsonPath('data.job.has_applied', true);

        // Employer sees and progresses the application
        $appId = $this->as($employer)->getJson('/api/employer/applications')->assertOk()->assertJsonPath('meta.total', 1)->json('data.0.id');
        $this->patchJson("/api/employer/applications/{$appId}/status", ['status' => 'interview'])->assertStatus(422);
        $this->patchJson("/api/employer/applications/{$appId}/status", ['status' => 'interview', 'interview_at' => now()->addDay()->toIso8601String()])
            ->assertOk()->assertJsonPath('data.status', 'Interview');
        $this->get("/api/employer/applications/{$appId}/resume")->assertOk();
        $this->getJson('/api/employer/dashboard')->assertOk()->assertJsonPath('data.stats.total_applications', 1)->assertJsonPath('data.stats.interviews_scheduled', 1);

        // Seeker sees status + notification + interview reminder
        $this->as($seeker)->getJson('/api/seeker/applications')->assertJsonPath('data.0.status', 'Interview');
        $this->getJson('/api/notifications')->assertOk()->assertJsonPath('meta.unread', 1);
        $this->getJson('/api/seeker/dashboard')->assertOk()->assertJsonCount(1, 'data.interviews');
    }

    public function test_interview_time_is_converted_to_app_timezone(): void
    {
        config(['app.timezone' => 'Asia/Kolkata']);
        date_default_timezone_set('Asia/Kolkata');
        $employer = $this->employer();
        $seeker = $this->seeker();
        $job = $this->jobFor($employer);
        $app = \App\Models\Application::create(['job_id' => $job->id, 'user_id' => $seeker->id, 'status' => 'pending']);

        $utc = now('UTC')->addDays(2)->setTime(9, 30)->format('Y-m-d\TH:i:s\Z'); // 09:30 UTC = 15:00 IST
        $this->as($employer)->patchJson("/api/employer/applications/{$app->id}/status", ['status' => 'interview', 'interview_at' => $utc])
            ->assertOk()->assertJsonPath('data.interview_label', fn ($v) => str_ends_with($v, '3:00 PM'));
        date_default_timezone_set('UTC');
    }

    public function test_free_employer_job_limit(): void
    {
        $employer = $this->employer();
        Setting::put(['free_employer_job_limit' => 1]);
        $payload = ['title' => 'A', 'description' => 'B', 'location' => 'C', 'type' => 'Gig'];
        $this->as($employer)->postJson('/api/jobs', $payload)->assertCreated();
        $this->postJson('/api/jobs', $payload)->assertForbidden();
    }

    public function test_moderation_when_auto_approve_off(): void
    {
        Setting::put(['auto_approve' => false]);
        $employer = $this->employer();
        $jobId = $this->as($employer)->postJson('/api/jobs', ['title' => 'A', 'description' => 'B', 'location' => 'C', 'type' => 'Gig'])
            ->assertCreated()->assertJsonPath('data.status', 'Pending')->json('data.id');
        $this->getJson('/api/jobs')->assertJsonPath('meta.total', 0);

        $admin = $this->admin();
        $reportId = $this->as($admin)->getJson('/api/admin/moderation')->assertOk()->json('data.items.0.id');
        $this->patchJson("/api/admin/moderation/{$reportId}", ['action' => 'approve'])->assertOk();
        $this->getJson('/api/jobs')->assertJsonPath('meta.total', 1);
        $this->assertEquals($jobId, $this->getJson('/api/jobs')->json('data.0.id'));
    }

    public function test_saved_jobs_limit_and_toggle(): void
    {
        $employer = $this->employer();
        $seeker = $this->seeker();
        Setting::put(['free_saved_jobs_limit' => 2]);
        $jobs = collect(range(1, 3))->map(fn ($i) => $this->jobFor($employer, ['title' => "Job $i"]));

        $this->as($seeker);
        $this->postJson("/api/jobs/{$jobs[0]->id}/save")->assertOk();
        $this->postJson("/api/jobs/{$jobs[1]->id}/save")->assertOk();
        $this->postJson("/api/jobs/{$jobs[2]->id}/save")->assertForbidden();
        $this->getJson('/api/saved-jobs')->assertJsonPath('meta.total', 2)->assertJsonPath('data.0.is_saved', true);
        $this->deleteJson("/api/jobs/{$jobs[0]->id}/save")->assertOk();
        $this->getJson('/api/saved-jobs')->assertJsonPath('meta.total', 1);
    }
}
