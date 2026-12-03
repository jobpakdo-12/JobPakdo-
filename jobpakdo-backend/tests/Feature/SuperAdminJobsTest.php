<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Report;
use App\Models\User;

class SuperAdminJobsTest extends ApiTestCase
{
    public function test_super_admin_manages_jobs_across_employers(): void
    {
        $superAdmin = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]);
        $employer = $this->employer();
        $otherEmployer = $this->employer();
        $removed = $this->jobFor($otherEmployer, ['status' => 'removed', 'moderation_status' => 'rejected']);

        $this->as($superAdmin)->getJson('/api/super-admin/jobs?status=removed')
            ->assertOk()->assertJsonPath('data.0.id', $removed->id);
        $this->getJson("/api/super-admin/jobs/{$removed->id}")->assertOk()->assertJsonPath('data.status_key', 'removed');
        $this->getJson("/api/jobs/{$removed->id}")->assertOk()->assertJsonPath('data.job.status_key', 'removed');
        $this->putJson("/api/super-admin/jobs/{$removed->id}", ['title' => 'Updated role'])
            ->assertOk()->assertJsonPath('data.title', 'Updated role');

        $payload = [
            'company_id' => $employer->company->id,
            'title' => 'Frontend Engineer',
            'description' => 'Build and maintain accessible interfaces.',
            'location' => 'Jabalpur',
            'type' => 'Full-time',
        ];
        $this->postJson('/api/super-admin/jobs', array_replace($payload, ['company_id' => null]))
            ->assertUnprocessable()->assertJsonValidationErrors('company_id');
        $suspended = $this->employer(['status' => 'suspended']);
        $this->postJson('/api/super-admin/jobs', array_replace($payload, ['company_id' => $suspended->company->id]))
            ->assertUnprocessable();
        $id = $this->postJson('/api/super-admin/jobs', $payload)
            ->assertCreated()->assertJsonPath('data.moderation_status', 'approved')->json('data.id');
        $this->assertDatabaseHas('jobs', ['id' => $id, 'user_id' => $employer->id, 'company_id' => $employer->company->id]);

        $application = Application::create(['job_id' => $id, 'user_id' => $this->seeker()->id, 'status' => 'pending']);
        $report = Report::create(['reportable_type' => 'job', 'reportable_id' => $id, 'reason' => 'Flagged']);
        $this->deleteJson("/api/super-admin/jobs/{$id}")->assertOk();
        $this->assertDatabaseMissing('jobs', ['id' => $id]);
        $this->assertDatabaseMissing('applications', ['id' => $application->id]);
        $this->assertDatabaseMissing('reports', ['id' => $report->id]);
    }

    public function test_public_registration_cannot_create_a_super_admin(): void
    {
        $email = 'privileged@example.com';

        $this->postJson('/api/register', [
            'role' => User::ROLE_SUPER_ADMIN,
            'name' => 'Example User',
            'email' => $email,
            'password' => 'StrongPassword123',
        ])->assertUnprocessable()->assertJsonValidationErrors('role');
        $this->assertDatabaseMissing('users', ['email' => $email]);
    }

    public function test_only_super_admin_can_use_platform_job_mutations(): void
    {
        $employer = $this->employer();
        $job = $this->jobFor($employer);

        $this->getJson('/api/super-admin/jobs')->assertUnauthorized();
        $this->as($this->admin())->getJson('/api/admin/jobs')->assertOk();
        $this->getJson('/api/super-admin/jobs')->assertForbidden();
        $this->getJson("/api/super-admin/jobs/{$job->id}")->assertForbidden();
        $this->postJson('/api/super-admin/jobs')->assertForbidden();
        $this->putJson("/api/super-admin/jobs/{$job->id}", ['title' => 'Unauthorized'])->assertForbidden();
        $this->deleteJson("/api/super-admin/jobs/{$job->id}")->assertForbidden();

        $this->as($this->employer())->putJson("/api/jobs/{$job->id}", ['title' => 'Unauthorized'])->assertForbidden();
        $this->as($employer)->putJson("/api/jobs/{$job->id}", ['title' => 'Owner edit'])->assertOk();
        $this->deleteJson("/api/super-admin/jobs/{$job->id}")->assertForbidden();

        $inactive = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN, 'is_active' => false]);
        $this->as($inactive);
        $inactive->withAccessToken($inactive->createToken('test')->accessToken);
        $this->deleteJson("/api/super-admin/jobs/{$job->id}")->assertForbidden();
        $this->assertDatabaseHas('jobs', ['id' => $job->id, 'title' => 'Owner edit']);
    }
}
