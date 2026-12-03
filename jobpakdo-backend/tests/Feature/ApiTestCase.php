<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\Job;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

abstract class ApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    protected function seeker(array $attrs = []): User
    {
        return User::factory()->create(array_merge(['role' => 'seeker'], $attrs));
    }

    protected function employer(array $companyAttrs = []): User
    {
        $u = User::factory()->create(['role' => 'employer']);
        Company::create(array_merge(['user_id' => $u->id, 'name' => 'Acme '.$u->id, 'industry' => 'IT'], $companyAttrs));

        return $u->fresh();
    }

    protected function admin(): User
    {
        return User::factory()->create(['role' => 'admin']);
    }

    protected function as(User $u): static
    {
        Sanctum::actingAs($u);

        return $this;
    }

    protected function jobFor(User $employer, array $attrs = []): Job
    {
        return Job::create(array_merge([
            'user_id' => $employer->id, 'company_id' => $employer->company->id, 'company' => $employer->company->name,
            'title' => 'Engineer', 'description' => 'Build things', 'location' => 'Bengaluru', 'type' => 'Full-time',
            'status' => 'live', 'moderation_status' => 'approved',
        ], $attrs));
    }
}
