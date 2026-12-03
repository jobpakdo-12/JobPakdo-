<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Setting;

class ApplicationFeedbackTest extends ApiTestCase
{
    public function test_feedback_leads_include_only_verified_active_applicants_who_opted_in(): void
    {
        Setting::put(['premium_early_access_hours' => 0]);
        $job = $this->jobFor($this->employer());
        $candidate = $this->seeker(['email' => 'candidate@example.com']);
        $other = $this->seeker();
        $unverified = $this->seeker(['email_verified_at' => null, 'notification_prefs' => ['feedback_contact' => true]]);
        $suspended = $this->seeker(['is_active' => false, 'notification_prefs' => ['feedback_contact' => true]]);
        $this->seeker(['notification_prefs' => ['feedback_contact' => true]]);
        foreach ([$unverified, $suspended] as $ineligible) {
            Application::create(['job_id' => $job->id, 'user_id' => $ineligible->id, 'status' => 'pending']);
        }

        $payload = ['job_id' => $job->id, 'resume_link' => 'https://example.com/resume.pdf'];
        $this->postJson('/api/applications', $payload)->assertUnauthorized();
        $this->as($candidate)->postJson('/api/applications', $payload + ['feedback_contact' => true])->assertCreated();
        $this->postJson('/api/applications', $payload + ['feedback_contact' => false])->assertConflict();
        $this->as($other)->postJson('/api/applications', $payload + ['feedback_contact' => false])->assertCreated();
        $this->getJson('/api/admin/users?feedback_leads=1')->assertForbidden();

        $admin = $this->admin();
        $this->as($admin)->getJson('/api/admin/users?feedback_leads=1')
            ->assertOk()->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.email', $candidate->email);

        $this->as($candidate)->putJson('/api/me/preferences', ['feedback_contact' => false])->assertOk();
        $this->as($admin)->getJson('/api/admin/users?feedback_leads=1')
            ->assertOk()->assertJsonPath('meta.total', 0);
    }

    public function test_expired_jobs_are_closed_and_reject_applications(): void
    {
        $job = $this->jobFor($this->employer(), ['expires_at' => now()->subDay(), 'created_at' => now()->subWeek()]);
        Setting::put(['premium_early_access_hours' => 0]);
        $this->getJson("/api/jobs/{$job->id}")->assertOk()->assertJsonPath('data.is_closed', true);
        $this->as($this->seeker())->postJson('/api/applications', [
            'job_id' => $job->id, 'resume_link' => 'https://example.com/resume.pdf',
        ])->assertUnprocessable();
        $this->assertDatabaseMissing('applications', ['job_id' => $job->id]);
    }

    public function test_registration_checks_uniqueness_after_normalizing_email(): void
    {
        $this->seeker(['email' => 'candidate@example.com']);
        $this->postJson('/api/register', [
            'role' => 'seeker',
            'name' => 'New Candidate',
            'email' => 'CANDIDATE@example.com',
            'password' => 'ExamplePass123',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }
}
