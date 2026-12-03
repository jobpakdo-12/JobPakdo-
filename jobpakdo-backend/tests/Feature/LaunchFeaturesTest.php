<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Plan;
use App\Models\Setting;
use App\Models\Subscription;
use App\Models\User;
use App\Notifications\ApplicationStatusChanged;
use App\Notifications\JobAlert;
use App\Notifications\NewApplicationReceived;
use App\Notifications\PlanActivated;
use App\Notifications\VerifyEmailAddress;
use App\Notifications\WeeklyDigest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

class LaunchFeaturesTest extends ApiTestCase
{
    private function premium(User $u, string $plan = 'premium'): User
    {
        $s = Subscription::create(['user_id' => $u->id, 'plan_id' => Plan::where('slug', $plan)->value('id'), 'amount' => 299]);
        $s->activate();

        return $u->fresh();
    }

    public function test_premium_early_access_window(): void
    {
        $employer = $this->employer();
        $fresh = $this->jobFor($employer, ['title' => 'Fresh Job']);
        $old = $this->jobFor($employer, ['title' => 'Old Job']);
        $old->forceFill(['created_at' => now()->subDays(2)])->save();

        $this->getJson('/api/jobs')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.title', 'Old Job');
        $this->getJson("/api/jobs/{$fresh->id}")->assertForbidden()->assertJsonPath('code', 'early_access');

        $free = $this->seeker();
        $this->as($free)->getJson('/api/jobs')->assertJsonPath('meta.total', 1);
        $this->postJson('/api/applications', ['job_id' => $fresh->id])->assertForbidden();

        $this->as($this->premium($this->seeker()))->getJson('/api/jobs')->assertJsonPath('meta.total', 2);
        $this->getJson("/api/jobs/{$fresh->id}")->assertOk()->assertJsonPath('data.job.early_access', true);

        // Sitemap only lists jobs everyone can open.
        $xml = $this->get('/sitemap.xml')->assertOk()->getContent();
        $this->assertStringContainsString("/jobs/{$old->id}<", $xml);
        $this->assertStringNotContainsString("/jobs/{$fresh->id}<", $xml);
    }

    public function test_advanced_filters_are_premium_only(): void
    {
        Setting::put(['premium_early_access_hours' => 0]);
        $employer = $this->employer();
        $this->jobFor($employer, ['title' => 'Low', 'salary' => '₹3L – ₹4L']);
        $this->jobFor($employer, ['title' => 'High', 'salary' => '₹20L – ₹30L']);

        $this->as($this->seeker())->getJson('/api/jobs?salary_min=1000000')
            ->assertJsonPath('meta.total', 2)->assertJsonPath('meta.advanced_filters_ignored', true);
        $this->as($this->premium($this->seeker()))->getJson('/api/jobs?salary_min=1000000')
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.title', 'High');
    }

    public function test_premium_candidates_rank_first_with_badge(): void
    {
        Storage::fake('local');
        foreach (['Free Fiona', 'Paid Pam'] as $name) {
            $u = $this->seeker(['name' => $name]);
            $u->resume()->create(['file_name' => 'cv.pdf', 'file_path' => 'x.pdf', 'visible' => true]);
            if ($name === 'Paid Pam') {
                $this->premium($u);
            }
        }
        $this->as($this->employer())->getJson('/api/candidates/search')
            ->assertJsonPath('data.0.name', 'Paid Pam')->assertJsonPath('data.0.is_premium', true)->assertJsonPath('data.1.is_premium', false);
    }

    public function test_registration_sends_verification_and_gates_actions(): void
    {
        Notification::fake();
        $token = $this->postJson('/api/register', ['role' => 'seeker', 'name' => 'Asha', 'email' => 'asha@x.com', 'password' => 'Secret123', 'phone' => '9876543210', 'city' => 'Pune'])
            ->assertCreated()->assertJsonPath('data.user.email_verified', false)->json('data.token');
        $user = User::where('email', 'asha@x.com')->first();

        $code = null;
        Notification::assertSentTo($user, VerifyEmailAddress::class, function ($notification) use (&$code) {
            $code = $notification->code;

            return true;
        });
        $this->assertMatchesRegularExpression('/^[0-9]{6}$/', $code);

        $this->withToken($token)->postJson('/api/posts', ['text' => 'hi'])->assertForbidden()->assertJsonPath('code', 'email_unverified');
        $this->withToken($token)->postJson('/api/email/verify-code', ['code' => $code === '000000' ? '000001' : '000000'])->assertUnprocessable();
        $this->withToken($token)->postJson('/api/email/verify-code', ['code' => $code])->assertOk();
        $this->assertDatabaseMissing('email_verification_codes', ['user_id' => $user->id]);
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $this->app['auth']->forgetGuards(); // a real next request loads the user afresh
        $this->withToken($token)->postJson('/api/posts', ['text' => 'hi'])->assertCreated();
    }

    public function test_application_emails_respect_preferences(): void
    {
        Notification::fake();
        Setting::put(['premium_early_access_hours' => 0]);
        Storage::fake('local');
        $employer = $this->employer();
        $job = $this->jobFor($employer);
        $seeker = $this->seeker();
        $seeker->resume()->create(['file_name' => 'cv.pdf', 'file_path' => 'x.pdf']);

        $appId = $this->as($seeker)->postJson('/api/applications', ['job_id' => $job->id])->assertCreated()->json('data.id');
        Notification::assertSentTo($employer, NewApplicationReceived::class);

        $this->as($employer)->patchJson("/api/employer/applications/{$appId}/status", ['status' => 'shortlisted'])->assertOk();
        Notification::assertSentTo($seeker, ApplicationStatusChanged::class);

        $seeker->update(['notification_prefs' => ['application_updates' => false]]);
        Notification::fake();
        $this->as($employer)->patchJson("/api/employer/applications/{$appId}/status", ['status' => 'rejected'])->assertOk();
        Notification::assertNotSentTo($seeker, ApplicationStatusChanged::class);
    }

    public function test_job_alerts_priority_for_premium_and_daily_for_free(): void
    {
        Notification::fake();
        $free = $this->seeker(['skills' => ['React'], 'city' => 'Pune']);
        $paid = $this->premium($this->seeker(['skills' => ['React'], 'city' => 'Pune']));
        $other = $this->seeker(['skills' => ['Nursing']]);

        $this->as($this->employer())->postJson('/api/jobs', ['title' => 'React Developer', 'description' => 'Build UI', 'location' => 'Pune', 'type' => 'Full-time'])->assertCreated();
        Notification::assertSentTo($paid, JobAlert::class, fn ($n) => $n->priority);
        Notification::assertNotSentTo($free, JobAlert::class);

        // Free users get it in the daily e-mail once the early-access window has passed.
        $this->travel(25)->hours();
        $this->artisan('jobpakdo:job-alerts')->assertSuccessful();
        Notification::assertSentTo($free, JobAlert::class, fn ($n) => ! $n->priority && $n->jobs->count() === 1);
        Notification::assertNotSentTo($other, JobAlert::class);

        // Not sent twice.
        Notification::fake();
        $this->artisan('jobpakdo:job-alerts')->assertSuccessful();
        Notification::assertNotSentTo($free, JobAlert::class);
    }

    public function test_weekly_digest(): void
    {
        Notification::fake();
        $employer = $this->employer();
        $job = $this->jobFor($employer);
        $seeker = $this->seeker(['skills' => ['Engineer']]);
        Application::create(['job_id' => $job->id, 'user_id' => $seeker->id, 'status' => 'pending']);
        $optedOut = $this->seeker(['notification_prefs' => ['weekly_digest' => false]]);

        $this->artisan('jobpakdo:weekly-digest')->assertSuccessful();
        Notification::assertSentTo($employer, WeeklyDigest::class);
        Notification::assertSentTo($seeker, WeeklyDigest::class);
        Notification::assertNotSentTo($optedOut, WeeklyDigest::class);
    }

    public function test_verification_resend_dispatches_to_the_signed_in_account(): void
    {
        Notification::fake();
        $user = $this->seeker(['email_verified_at' => null]);

        $this->postJson('/api/email/verification-notification')->assertUnauthorized();
        $this->as($user)->postJson('/api/email/verification-notification')->assertOk();
        Notification::assertSentTo($user, VerifyEmailAddress::class);
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_configured_turnstile_requires_a_token_on_public_forms(): void
    {
        config(['services.turnstile' => ['site_key' => 'test-site-key', 'secret' => 'test-secret']]);
        Http::fake(['challenges.cloudflare.com/*' => Http::response(['success' => true], 200)]);
        $fields = ['name' => 'JobPakdo Test', 'email' => 'launch@example.com'];

        $this->getJson('/api/settings/public')->assertJsonPath('data.turnstile_site_key', 'test-site-key');
        $this->postJson('/api/register', $fields + ['role' => 'seeker', 'password' => 'TestPassword123'])
            ->assertUnprocessable()->assertJsonValidationErrors('captcha');
        $this->postJson('/api/forgot-password', $fields)
            ->assertUnprocessable()->assertJsonValidationErrors('captcha');
        $this->postJson('/api/contact', $fields + ['message' => 'Test launch support'])
            ->assertUnprocessable()->assertJsonValidationErrors('captcha');
        Http::assertNothingSent();

        $this->postJson('/api/contact', $fields + ['message' => 'Test launch support', 'captcha' => 'test-token'])
            ->assertCreated();
        Http::assertSentCount(1);

        config(['services.turnstile.secret' => null]);
        $this->getJson('/api/settings/public')->assertJsonPath('data.turnstile_site_key', null);
    }

    public function test_razorpay_checkout_verify_webhook_and_invoice(): void
    {
        Notification::fake();
        config(['services.razorpay' => ['key_id' => 'rzp_test_x', 'key_secret' => 'secret', 'webhook_secret' => 'whsec']]);
        Setting::put(['company_legal_name' => 'Example Pvt Ltd', 'gst_percent' => 18]);
        Http::fake(['api.razorpay.com/*' => Http::response(['id' => 'order_123', 'amount' => 29900], 200)]);
        $seeker = $this->seeker();

        $this->getJson('/api/settings/public')->assertJsonPath('data.payments_enabled', true)->assertJsonMissingPath('data.razorpay_key_secret');

        $order = $this->as($seeker)->postJson('/api/subscription/checkout', ['plan' => 'premium'])->assertCreated()->json('data');
        $this->assertSame('order_123', $order['order_id']);
        Http::assertSent(fn ($r) => $r['amount'] === 29900 && $r['currency'] === 'INR');

        $this->postJson('/api/subscription/verify', ['razorpay_order_id' => 'order_123', 'razorpay_payment_id' => 'pay_1', 'razorpay_signature' => 'bad'])->assertStatus(422);
        $sig = hash_hmac('sha256', 'order_123|pay_1', 'secret');
        $this->postJson('/api/subscription/verify', ['razorpay_order_id' => 'order_123', 'razorpay_payment_id' => 'pay_1', 'razorpay_signature' => $sig])
            ->assertOk()->assertJsonPath('data.status', 'Active');
        $this->getJson('/api/me')->assertJsonPath('data.is_premium', true);
        Notification::assertSentTo($seeker, PlanActivated::class);

        $id = $order['subscription_id'];
        $this->getJson("/api/subscription/invoices/{$id}")->assertOk()
            ->assertJsonPath('data.total', 299)->assertJsonPath('data.tax', 46)->assertJsonPath('data.taxable', 253)
            ->assertJsonPath('data.seller.name', 'Example Pvt Ltd');
        $this->as($this->seeker())->getJson("/api/subscription/invoices/{$id}")->assertForbidden();

        // Webhook: wrong signature rejected; valid one is idempotent.
        $payload = json_encode(['event' => 'payment.captured', 'payload' => ['payment' => ['entity' => ['id' => 'pay_1', 'order_id' => 'order_123']]]]);
        $this->call('POST', '/api/webhooks/razorpay', [], [], [], ['HTTP_X_RAZORPAY_SIGNATURE' => 'nope', 'CONTENT_TYPE' => 'application/json'], $payload)->assertStatus(400);
        $this->call('POST', '/api/webhooks/razorpay', [], [], [], ['HTTP_X_RAZORPAY_SIGNATURE' => hash_hmac('sha256', $payload, 'whsec'), 'CONTENT_TYPE' => 'application/json'], $payload)->assertOk();
        $this->assertSame(1, Subscription::where('status', 'active')->count());

        // A retried event must never restore an already paid, cancelled plan.
        Subscription::findOrFail($id)->update(['status' => 'cancelled']);
        $this->call('POST', '/api/webhooks/razorpay', [], [], [], ['HTTP_X_RAZORPAY_SIGNATURE' => hash_hmac('sha256', $payload, 'whsec'), 'CONTENT_TYPE' => 'application/json'], $payload)->assertOk();
        $this->assertDatabaseHas('subscriptions', ['id' => $id, 'status' => 'cancelled']);
    }

    public function test_export_and_delete_account(): void
    {
        Storage::fake('public');
        Storage::fake('local');
        $seeker = User::factory()->create(['role' => 'seeker', 'password' => 'Secret123', 'headline' => 'Dev']);
        $token = $seeker->createToken('t')->plainTextToken;
        $this->withToken($token)->postJson('/api/resume', ['resume' => UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf')])->assertCreated();

        $this->withToken($token)->getJson('/api/me/export')->assertOk()->assertJsonPath('profile.headline', 'Dev')->assertJsonPath('resume.file_name', 'cv.pdf');

        $this->withToken($token)->deleteJson('/api/me', ['password' => 'wrong'])->assertStatus(422);
        $this->withToken($token)->deleteJson('/api/me', ['password' => 'Secret123'])->assertOk();
        $this->assertNull(User::find($seeker->id));
        $this->assertEmpty(Storage::disk('local')->allFiles());

        $admin = User::factory()->create(['role' => 'admin', 'password' => 'Secret123']);
        $this->as($admin)->deleteJson('/api/me', ['password' => 'Secret123'])->assertStatus(422);
    }

    public function test_public_settings_only_expose_safe_keys(): void
    {
        Setting::put(['company_legal_name' => 'Example Pvt Ltd', 'free_employer_job_limit' => 7]);
        $this->getJson('/api/settings/public')->assertOk()
            ->assertJsonPath('data.company_legal_name', 'Example Pvt Ltd')
            ->assertJsonMissingPath('data.free_employer_job_limit')
            ->assertJsonMissingPath('data.auto_approve');
    }
}
