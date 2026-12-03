<?php

namespace Tests\Feature;

class AccessControlTest extends ApiTestCase
{
    public function test_guests_get_401_on_protected_routes(): void
    {
        foreach (['/api/me', '/api/seeker/dashboard', '/api/employer/dashboard', '/api/admin/dashboard', '/api/notifications'] as $url) {
            $this->getJson($url)->assertStatus(401)->assertJsonPath('success', false);
        }
    }

    public function test_admin_routes_forbidden_for_non_admins(): void
    {
        foreach ([$this->seeker(), $this->employer()] as $user) {
            $this->as($user);
            $this->getJson('/api/admin/users')->assertForbidden();
            $this->postJson('/api/admin/blogs', ['title' => 't', 'content' => 'c'])->assertForbidden();
            $this->patchJson('/api/admin/users/1/status')->assertForbidden();
            $this->deleteJson('/api/admin/faqs/1')->assertForbidden();
        }
    }

    public function test_role_specific_routes(): void
    {
        $this->as($this->seeker())->postJson('/api/jobs', [])->assertForbidden();
        $this->as($this->employer())->postJson('/api/applications', ['job_id' => 1])->assertForbidden();
        $this->as($this->seeker())->getJson('/api/candidates/search')->assertForbidden();
    }

    public function test_employer_cannot_touch_other_employers_jobs_or_applications(): void
    {
        $a = $this->employer();
        $b = $this->employer();
        $job = $this->jobFor($a);
        $this->as($b)->putJson("/api/jobs/{$job->id}", ['title' => 'Hacked'])->assertForbidden();
        $this->as($b)->deleteJson("/api/jobs/{$job->id}")->assertForbidden();

        $seeker = $this->seeker();
        $app = \App\Models\Application::create(['job_id' => $job->id, 'user_id' => $seeker->id, 'status' => 'pending']);
        $this->as($b)->patchJson("/api/employer/applications/{$app->id}/status", ['status' => 'rejected'])->assertForbidden();
        $this->as($b)->getJson("/api/employer/applications/{$app->id}/resume")->assertForbidden();
    }

    public function test_conversations_are_private(): void
    {
        $a = $this->seeker();
        $b = $this->employer();
        $c = $this->seeker();
        $id = $this->as($a)->postJson('/api/conversations', ['receiver_id' => $b->id, 'message' => 'Hi'])->assertOk()->json('data.id');
        $this->as($c)->getJson("/api/conversations/{$id}")->assertForbidden();
        $this->as($c)->postJson("/api/conversations/{$id}/messages", ['message' => 'x'])->assertForbidden();
        $this->as($b)->getJson("/api/conversations/{$id}")->assertOk()->assertJsonPath('data.messages.0.message', 'Hi');
    }

    public function test_unknown_endpoint_and_missing_record_are_json_404(): void
    {
        $this->getJson('/api/nope')->assertNotFound()->assertJsonPath('success', false);
        $this->getJson('/api/jobs/999999')->assertNotFound()->assertJsonPath('success', false);
    }
}
