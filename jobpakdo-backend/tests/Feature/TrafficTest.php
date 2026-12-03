<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Str;

class TrafficTest extends ApiTestCase
{
    public function test_public_views_are_deduplicated_and_reports_require_super_admin(): void
    {
        $view = ['id' => (string) Str::uuid(), 'visitor' => (string) Str::uuid(), 'page' => '/jobs/12'];

        $this->postJson('/api/traffic/views', $view)->assertNoContent();
        $this->postJson('/api/traffic/views', $view)->assertNoContent();
        $this->postJson('/api/traffic/views', array_replace($view, ['id' => (string) Str::uuid(), 'page' => '/']))
            ->assertNoContent();
        $this->postJson('/api/traffic/views', array_replace($view, ['page' => '/jobs/12?email=user@example.com']))
            ->assertUnprocessable()->assertJsonValidationErrors('page');

        $this->assertDatabaseCount('traffic_views', 2);
        $this->getJson('/api/super-admin/traffic')->assertUnauthorized();
        $this->as($this->admin())->getJson('/api/super-admin/traffic')->assertForbidden();

        $superAdmin = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]);
        $this->as($superAdmin)->getJson('/api/super-admin/traffic?days=7')
            ->assertOk()
            ->assertJsonPath('data.views', 2)
            ->assertJsonPath('data.visitors', 1)
            ->assertJsonPath('data.daily.6.views', 2)
            ->assertJsonCount(7, 'data.daily')
            ->assertJsonCount(2, 'data.pages');
    }

    public function test_job_and_company_view_counters_are_visible_only_to_super_admin(): void
    {
        $employer = $this->employer();
        \App\Models\Setting::put(['premium_early_access_hours' => 0]);
        $job = $this->jobFor($employer);
        $jobUrl = "/api/jobs/{$job->id}";
        $companyUrl = "/api/companies/{$employer->company->id}";

        $this->getJson($jobUrl)->assertOk()->assertJsonMissingPath('data.job.views');
        foreach ([$employer, $this->admin()] as $account) {
            $this->as($account)->getJson($jobUrl)->assertOk()->assertJsonMissingPath('data.job.views');
            $this->getJson($companyUrl)->assertOk()->assertJsonMissingPath('data.company.profile_views');
        }

        $this->as(User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]));
        $this->getJson($jobUrl)->assertOk()->assertJsonStructure(['data' => ['job' => ['views']]]);
        $this->getJson($companyUrl)->assertOk()->assertJsonStructure(['data' => ['company' => ['profile_views']]]);
    }
}
