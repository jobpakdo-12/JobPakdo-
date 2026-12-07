<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserActivity;
use App\Support\MongoUserActivity;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use MongoDB\Driver\Command;
use MongoDB\Driver\Manager;
use MongoDB\Driver\Query;

class MongoUserActivityTest extends ApiTestCase
{
    public function test_mongodb_records_login_and_supports_admin_view_export_and_deletion(): void
    {
        if (! extension_loaded('mongodb') || getenv('RUN_MONGO_ACTIVITY_TESTS') !== '1') {
            $this->markTestSkipped('Set RUN_MONGO_ACTIVITY_TESTS=1 with the MongoDB PHP extension and a local test server.');
        }

        $uri = 'mongodb://127.0.0.1:27017';
        $database = 'jobpakdo_test_'.bin2hex(random_bytes(8));
        config(['activity.store' => 'mongodb', 'activity.mongodb_uri' => $uri, 'activity.mongodb_database' => $database]);

        try {
            app(MongoUserActivity::class)->prepare();
            Notification::fake();
            $existing = $this->seeker();
            $this->artisan('jobpakdo:mongo-sync-users')->assertSuccessful();
            $manager = new Manager($uri);
            $this->assertSame($existing->email, $manager->executeQuery($database.'.users', new Query(['_id' => $existing->id]))->toArray()[0]->email);

            $id = $this->postJson('/api/register', [
                'name' => 'Mongo Candidate',
                'email' => 'mongo-candidate@example.com',
                'phone' => '+919000000000',
                'city' => 'Jabalpur',
                'role' => 'seeker',
                'password' => 'ExamplePassword123',
            ])->assertCreated()->json('data.user.id');
            $user = User::findOrFail($id);
            $contact = $manager->executeQuery($database.'.users', new Query(['_id' => $id]))->toArray()[0];
            $this->assertSame($user->email, $contact->email);
            $this->assertSame($user->phone, $contact->phone);
            $this->assertFalse(property_exists($contact, 'password'));
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'WrongPassword123'])->assertUnauthorized();
            $this->assertSame([], $manager->executeQuery($database.'.user_activities', new Query([
                'user_id' => $id, 'event' => 'account.signed_in',
            ]))->toArray());

            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'ExamplePassword123'])->assertOk();
            $this->assertFalse(UserActivity::where('user_id', $user->id)->exists());

            $this->as($user)->getJson('/api/super-admin/activity')->assertForbidden();
            $this->getJson('/api/me/export')->assertOk()->assertJsonPath('activity.0.event', 'account.registered');

            $superAdmin = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]);
            $this->as($superAdmin)->getJson("/api/super-admin/activity?user_id={$user->id}")
                ->assertOk()->assertJsonPath('meta.total', 2)
                ->assertJsonPath('data.0.user.id', $user->id)
                ->assertJsonPath('data.0.event', 'account.signed_in');

            Storage::fake('local');
            $this->as($user)
                ->postJson('/api/resume', ['resume' => UploadedFile::fake()->create('cv.pdf', 4096, 'application/pdf')])
                ->assertCreated();
            $this->postJson('/api/resume', ['resume' => UploadedFile::fake()->create('updated.pdf', 4096, 'application/pdf')])
                ->assertCreated()->assertJsonPath('data.resume.file_name', 'updated.pdf');
            $this->as($user->fresh())->get('/api/resume/download')->assertDownload('updated.pdf');
            $this->assertCount(2, $manager->executeQuery($database.'.user_activities', new Query([
                'user_id' => $id, 'event' => 'resume.uploaded',
            ]))->toArray());

            $this->as($user)->deleteJson('/api/me', ['password' => 'ExamplePassword123'])->assertOk();
            $this->assertSame([], app(MongoUserActivity::class)->export((int) $user->id));
            $this->assertSame([], $manager->executeQuery($database.'.users', new Query(['_id' => $id]))->toArray());
        } finally {
            (new Manager($uri, ['serverSelectionTimeoutMS' => 3000]))
                ->executeCommand($database, new Command(['dropDatabase' => 1]))->toArray();
        }
    }
}
