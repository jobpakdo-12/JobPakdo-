<?php

namespace Database\Seeders;

use App\Models\Faq;
use App\Models\Plan;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Production-safe base data. Safe to run more than once:  php artisan db:seed --force
 * Demo content for local testing lives in DemoSeeder:      php artisan db:seed --class=DemoSeeder
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->seedPlans();
        $this->seedFaqs();
        $this->seedAdmin();
    }

    private function seedPlans(): void
    {
        $plans = [
            [
                'slug' => 'free', 'name' => 'Free', 'audience' => 'seeker', 'price_monthly' => 0, 'price_yearly' => 0, 'sort_order' => 1,
                'features' => [
                    ['Search & apply to jobs', true], ['Basic profile', true], ['5 saved jobs', true], ['Standard job alerts', true],
                    ['Early access to jobs', false], ['Advanced filters', false], ['Premium badge', false],
                ],
            ],
            [
                'slug' => 'premium', 'name' => 'Premium', 'audience' => 'seeker', 'price_monthly' => 299, 'price_yearly' => 2870, 'highlight' => true, 'sort_order' => 2,
                'features' => [
                    ['Search & apply to jobs', true], ['Enhanced profile visibility', true], ['Unlimited saved jobs', true], ['Priority job alerts', true],
                    ['Early access to jobs', true], ['Advanced filters', true], ['Premium badge', true],
                ],
            ],
            [
                'slug' => 'employer', 'name' => 'Employer', 'audience' => 'employer', 'price_monthly' => 4999, 'price_yearly' => 47990, 'job_limit' => null, 'sort_order' => 3,
                'features' => [
                    ['Post unlimited jobs', true], ['Candidate search', true], ['Company branding page', true], ['Featured job listings', true],
                    ['Applicant tracking', true], ['Analytics dashboard', true], ['Dedicated support', true],
                ],
            ],
        ];

        foreach ($plans as $p) {
            Plan::updateOrCreate(['slug' => $p['slug']], $p);
        }
    }

    private function seedFaqs(): void
    {
        if (Faq::exists()) {
            return;
        }
        $faqs = [
            ['Is JobPakdo free for job seekers?', 'Yes, creating a profile, searching and applying to jobs is completely free. Premium unlocks advanced filters and early access to select listings.'],
            ['How are companies verified?', 'We verify company domains, registration details, and monitor job postings for authenticity before granting a Verified badge.'],
            ['Can I apply for internships and gig work too?', 'Yes — use the Internship or Gig Work filters on the Jobs page to browse relevant opportunities.'],
            ['How do I post a job as an employer?', 'Register as an Employer, complete your company profile, and use the Job Posts section of your dashboard to publish a listing.'],
            ['What does Premium include?', 'Early access to jobs, advanced filters, unlimited saved jobs, priority alerts, and a Premium badge on your profile.'],
            ['How can I report a suspicious job posting?', 'Use the Report Job button on any job detail page. Our moderation team reviews reports within 24 hours.'],
        ];
        foreach ($faqs as [$q, $a]) {
            Faq::create(['question' => $q, 'answer' => $a, 'status' => 'published']);
        }
    }

    private function seedAdmin(): void
    {
        $email = env('ADMIN_EMAIL');
        $password = env('ADMIN_PASSWORD');

        if (! $email || ! $password) {
            $this->command?->warn('ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin user. Run: php artisan jobpakdo:create-admin');

            return;
        }

        $admin = User::firstOrNew(['email' => strtolower($email)]);
        if ($admin->role === User::ROLE_SUPER_ADMIN) {
            return;
        }

        $admin->fill(['name' => env('ADMIN_NAME', 'JobPakdo Admin'), 'role' => 'admin', 'is_active' => true]);
        if (! $admin->exists) {
            $admin->password = $password;
        }
        $admin->email_verified_at ??= now();
        $admin->save();
        $this->command?->info("Admin ready: {$admin->email}");
    }
}
