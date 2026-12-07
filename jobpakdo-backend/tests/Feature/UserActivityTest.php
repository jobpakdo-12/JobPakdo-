<?php

namespace Tests\Feature;

use App\Models\Resume;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

class UserActivityTest extends ApiTestCase
{
    public function test_successful_actions_are_recorded_and_only_super_admin_can_list_them(): void
    {
        Notification::fake();
        Storage::fake('local');
        $credentials = ['email' => 'activity@example.com', 'password' => 'CandidatePass123'];
        $id = $this->postJson('/api/register', $credentials + ['name' => 'Activity User', 'role' => 'seeker', 'phone' => '9876543210', 'city' => 'Indore'])
            ->assertCreated()->json('data.user.id');

        $this->postJson('/api/login', array_replace($credentials, ['password' => 'wrong']))->assertUnauthorized();
        $this->postJson('/api/login', $credentials)->assertOk();
        $user = User::findOrFail($id);
        $this->as($user)->putJson('/api/me', ['headline' => 'Developer'])->assertOk();
        $this->postJson('/api/resume', [])->assertUnprocessable();
        $this->postJson('/api/resume', ['resume' => UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf')])
            ->assertCreated()->assertJsonPath('data.resume.visible', false);

        $job = $this->jobFor($this->employer());
        Setting::put(['premium_early_access_hours' => 0]);
        $this->postJson('/api/applications', ['job_id' => $job->id])->assertForbidden();
        $user->markEmailAsVerified();
        $this->postJson('/api/applications', ['job_id' => $job->id])->assertCreated();

        $this->getJson('/api/super-admin/activity')->assertForbidden();
        $this->getJson('/api/me/export')->assertOk()->assertJsonCount(5, 'activity');
        $this->as($this->admin())->getJson('/api/super-admin/activity')->assertForbidden();

        $superAdmin = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]);
        $this->as($superAdmin)->getJson("/api/super-admin/activity?user_id={$id}")
            ->assertOk()->assertJsonPath('meta.total', 5)
            ->assertJsonPath('data.0.event', 'application.submitted')
            ->assertJsonPath('data.0.user.id', $id);

        $this->as($user)->deleteJson('/api/me', ['password' => $credentials['password']])->assertOk();
        $this->assertDatabaseMissing('user_activities', ['user_id' => $id]);
    }

    public function test_resume_replacement_preserves_visibility_and_removes_old_file(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        $this->as($seeker)->postJson('/api/resume', ['resume' => UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf')])
            ->assertCreated()->assertJsonPath('data.resume.visible', false);
        $oldPath = Resume::where('user_id', $seeker->id)->firstOrFail()->file_path;
        $this->patchJson('/api/resume/visibility', ['visible' => true])->assertOk();

        $this->postJson('/api/resume', ['resume' => UploadedFile::fake()->create('updated.pdf', 10, 'application/pdf')])
            ->assertCreated()->assertJsonPath('data.resume.visible', true);
        Storage::disk('local')->assertMissing($oldPath);
        $this->assertDatabaseCount('resumes', 1);
    }

    public function test_database_resume_is_downloadable_after_replacing_the_local_file(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        $this->as($seeker)->postJson('/api/resume', [
            'resume' => UploadedFile::fake()->create('old.pdf', 10, 'application/pdf'),
        ])->assertCreated();
        $oldPath = $seeker->fresh()->resume->file_path;

        config(['filesystems.store_resumes_in_database' => true]);
        $contents = "%PDF-1.4\n% JobPakdo test résumé\n%%EOF\n";
        $resumeId = $this->postJson('/api/resume', [
            'resume' => UploadedFile::fake()->createWithContent('updated.pdf', $contents),
        ])->assertCreated()->json('data.resume.id');
        Storage::disk('local')->assertMissing($oldPath);
        $download = $this->as($seeker->fresh())->get('/api/resume/download')->assertDownload('updated.pdf');
        $this->assertSame($contents, $download->streamedContent());

        $this->deleteJson("/api/resume/{$resumeId}")->assertOk();
        $this->assertDatabaseMissing('resume_files', ['resume_id' => $resumeId]);
    }
}
