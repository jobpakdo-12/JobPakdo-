<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\Setting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class PlatformTest extends ApiTestCase
{
    public function test_feed_like_toggle_comment_and_company_posts(): void
    {
        $employer = $this->employer();
        $seeker = $this->seeker();

        $postId = $this->as($employer)->postJson('/api/posts', ['text' => 'Hiring!'])->assertCreated()->assertJsonPath('data.isCompany', true)->json('data.id');

        $this->as($seeker)->postJson("/api/posts/{$postId}/like")->assertJsonPath('data.liked', true)->assertJsonPath('data.likes', 1);
        $this->postJson("/api/posts/{$postId}/like")->assertJsonPath('data.liked', false)->assertJsonPath('data.likes', 0);
        $this->postJson("/api/posts/{$postId}/comments", ['comment' => 'Nice'])->assertCreated()->assertJsonPath('data.comments', 1);
        $this->getJson("/api/posts/{$postId}/comments")->assertJsonPath('data.0.comment', 'Nice');
        $this->deleteJson("/api/posts/{$postId}")->assertForbidden();
        $this->getJson('/api/feed')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("/api/companies/{$employer->company->id}")->assertOk()->assertJsonCount(1, 'data.posts');
    }

    public function test_follow_company(): void
    {
        $employer = $this->employer();
        $cid = $employer->company->id;
        $this->as($this->seeker())->postJson("/api/companies/{$cid}/follow")->assertJsonPath('data.following', true);
        $this->getJson('/api/companies')->assertJsonPath('data.0.is_following', true)->assertJsonPath('data.0.followers', 1);
        $this->deleteJson("/api/companies/{$cid}/follow")->assertJsonPath('data.following', false);
    }

    public function test_subscription_request_and_admin_activation(): void
    {
        $seeker = $this->seeker();
        $this->as($seeker)->postJson('/api/subscription/request', ['plan' => 'employer'])->assertStatus(422);
        $subId = $this->postJson('/api/subscription/request', ['plan' => 'premium', 'billing_cycle' => 'yearly'])->assertCreated()->json('data.id');
        $this->postJson('/api/subscription/request', ['plan' => 'premium'])->assertStatus(409);

        $this->as($this->admin())->getJson('/api/admin/subscriptions')->assertOk()->assertJsonPath('meta.stats.pending', 1);
        $this->patchJson("/api/admin/subscriptions/{$subId}", ['action' => 'activate'])->assertOk();

        $this->as($seeker)->getJson('/api/me')->assertJsonPath('data.is_premium', true);
        $this->getJson('/api/subscription')->assertJsonPath('data.active.plan', 'Premium');
    }

    public function test_admin_management_endpoints(): void
    {
        $employer = $this->employer();
        $seeker = $this->seeker();
        $job = $this->jobFor($employer);
        $this->as($this->admin());

        $this->getJson('/api/admin/dashboard')->assertOk()->assertJsonStructure(['data' => ['stats', 'revenue_chart', 'moderation_queue', 'recent_signups']]);
        $this->getJson('/api/admin/reports')->assertOk()->assertJsonCount(6, 'data.user_growth');
        $this->getJson('/api/admin/users?q='.urlencode($seeker->email))->assertJsonPath('meta.total', 1);
        $this->patchJson("/api/admin/users/{$seeker->id}/status", ['is_active' => false])->assertJsonPath('data.status', 'Suspended');
        $this->patchJson("/api/admin/employers/{$employer->company->id}/verify")->assertJsonPath('data.status', 'Verified');
        $this->patchJson("/api/admin/jobs/{$job->id}/feature")->assertJsonPath('data.featured', true);
        $this->patchJson("/api/admin/jobs/{$job->id}/remove")->assertJsonPath('data.status', 'Removed');
        $this->getJson('/api/jobs')->assertJsonPath('meta.total', 0);
        $this->patchJson("/api/admin/jobs/{$job->id}/restore")->assertJsonPath('data.status', 'Live');
        $this->patchJson("/api/admin/employers/{$employer->company->id}/suspend")->assertJsonPath('data.status', 'Suspended');
        $this->getJson('/api/jobs')->assertJsonPath('meta.total', 0);

        $this->putJson('/api/admin/settings', ['support_email' => 'help@x.com', 'plans' => [['slug' => 'premium', 'price_monthly' => 349]]])
            ->assertOk()->assertJsonPath('data.settings.support_email', 'help@x.com');
        $this->getJson('/api/plans')->assertJsonPath('data.1.price_monthly', 349);
    }

    public function test_cms_crud(): void
    {
        $this->as($this->admin());
        $blogId = $this->postJson('/api/admin/blogs', ['title' => 'Hello World', 'content' => 'Body text', 'status' => 'draft'])->assertCreated()->json('data.id');
        $this->getJson('/api/blogs')->assertJsonPath('meta.total', 0);
        $this->putJson("/api/admin/blogs/{$blogId}", ['status' => 'published'])->assertOk();
        $this->getJson('/api/blogs/hello-world')->assertOk()->assertJsonPath('data.title', 'Hello World');

        $faqId = $this->postJson('/api/admin/faqs', ['question' => 'Q?', 'answer' => 'A'])->assertCreated()->json('data.id');
        $this->getJson('/api/faqs')->assertOk();
        $this->deleteJson("/api/admin/faqs/{$faqId}")->assertOk();

        $this->postJson('/api/admin/announcements', ['title' => 'T', 'message' => 'M'])->assertCreated();
        $this->getJson('/api/announcements')->assertJsonCount(1, 'data');

        $adId = $this->postJson('/api/admin/ads', ['title' => 'Ad', 'link_url' => 'https://x.com'])->assertCreated()->json('data.id');
        $this->getJson('/api/ads')->assertJsonCount(1, 'data.ads');
        $this->postJson("/api/ads/{$adId}/click")->assertJsonPath('data.link_url', 'https://x.com');
        $this->getJson('/api/admin/ads')->assertJsonPath('data.stats.clicks', 1);
    }

    public function test_maintenance_mode_blocks_public_api_but_not_admin(): void
    {
        Setting::put(['maintenance_mode' => true]);
        $this->getJson('/api/jobs')->assertStatus(503);
        $this->as($this->admin())->getJson('/api/admin/dashboard')->assertOk();
        $this->getJson('/api/settings/public')->assertOk();
    }

    public function test_public_endpoints_and_uploads(): void
    {
        Storage::fake('public');
        $this->getJson('/api/stats')->assertOk();
        $this->getJson('/api/plans')->assertOk()->assertJsonCount(3, 'data');
        $this->postJson('/api/contact', ['name' => 'A', 'email' => 'a@b.com', 'message' => 'Hi'])->assertCreated();
        $this->postJson('/api/newsletter', ['email' => 'a@b.com'])->assertOk();

        $employer = $this->employer();
        $this->as($employer)->postJson('/api/employer/company/logo', ['logo' => UploadedFile::fake()->image('l.png')])->assertOk();
        $this->putJson('/api/employer/company', ['name' => 'Renamed Co', 'industry' => 'Fintech'])->assertOk()->assertJsonPath('data.name', 'Renamed Co');

        $seeker = $this->seeker();
        $this->as($seeker)->postJson('/api/me/avatar', ['avatar' => UploadedFile::fake()->image('a.jpg')])->assertOk();
    }
}
