<?php

namespace Database\Seeders;

use App\Models\Ad;
use App\Models\Announcement;
use App\Models\Application;
use App\Models\Blog;
use App\Models\Company;
use App\Models\Job;
use App\Models\Plan;
use App\Models\Post;
use App\Models\Report;
use App\Models\Subscription;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Sample content for local development / demos ONLY — never run on production.
 *   php artisan db:seed --class=DemoSeeder
 *
 * Demo logins (password for all: Password@123)
 *   admin@jobpakdo.test     seeker@jobpakdo.test     employer@jobpakdo.test
 */
class DemoSeeder extends Seeder
{
    private const PASSWORD = 'Password@123';

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('DemoSeeder refuses to run in production.');

            return;
        }

        $this->call(DatabaseSeeder::class);

        User::updateOrCreate(['email' => 'admin@jobpakdo.test'], ['name' => 'Platform Admin', 'role' => 'admin', 'password' => self::PASSWORD, 'is_active' => true]);

        $companies = [
            ['Nimbus Tech', 'Software / SaaS', true, 'Bengaluru, India', '51-200', 'employer@jobpakdo.test', 'Meera Kapoor'],
            ['Litmus Finance', 'Fintech', true, 'Mumbai, India', '200+', 'hr@litmus.test', 'Karan Mehta'],
            ['Quanta Labs', 'Data & AI', false, 'Remote', '11-50', 'hr@quanta.test', 'Neha Joshi'],
            ['Frame Studio', 'Design Agency', true, 'Pune, India', '11-50', 'hr@frame.test', 'Sana Iqbal'],
            ['QuickDash', 'Logistics', false, 'Hyderabad, India', '200+', 'hr@quickdash.test', 'Vikram Rao'],
            ['Orbital Health', 'Healthcare', true, 'Chennai, India', '51-200', 'hr@orbital.test', 'Dr. Asha Menon'],
        ];

        $companyModels = [];
        foreach ($companies as [$name, $industry, $verified, $hq, $size, $email, $hr]) {
            $user = User::updateOrCreate(['email' => $email], ['name' => $hr, 'role' => 'employer', 'password' => self::PASSWORD, 'phone' => '+91 98765 43210', 'headline' => "Talent Acquisition, {$name}", 'is_active' => true]);
            $companyModels[$name] = Company::updateOrCreate(['user_id' => $user->id], [
                'name' => $name, 'industry' => $industry, 'verified' => $verified, 'hq' => $hq, 'size' => $size, 'founded' => '2018',
                'website' => 'www.'.Str::slug($name, '').'.com',
                'about' => "{$name} is a fast-growing ".strtolower($industry)." company building products trusted by thousands of customers across India. We value ownership, craft and continuous learning.",
            ]);
        }

        $jobs = [
            ['Senior Frontend Engineer', 'Nimbus Tech', 'Bengaluru', '₹18L – ₹28L', '4-7 yrs', 'Full-time', true, true, 'IT', 'Build and scale our design system and core web application used by 2M+ users.', ['React', 'TypeScript', 'REST APIs', 'Git']],
            ['Product Marketing Manager', 'Litmus Finance', 'Mumbai', '₹14L – ₹20L', '3-6 yrs', 'Full-time', false, false, 'Marketing', 'Own go-to-market strategy for our lending product line across India.', ['GTM', 'Positioning', 'Analytics']],
            ['Data Analyst Intern', 'Quanta Labs', 'Remote', '₹25,000/mo', 'Fresher', 'Internship', true, false, 'IT', 'Work with the analytics team on churn models and dashboarding.', ['SQL', 'Python', 'Excel']],
            ['UI/UX Designer', 'Frame Studio', 'Pune', '₹9L – ₹15L', '2-4 yrs', 'Full-time', true, true, 'Marketing', 'Design end-to-end product experiences for B2B SaaS clients.', ['Figma', 'UX Research', 'Prototyping']],
            ['Delivery Partner (Gig)', 'QuickDash', 'Hyderabad', '₹350-₹600/day', 'Any', 'Gig', false, false, 'Gig Jobs', 'Flexible delivery slots, weekly payouts, no long-term commitment.', ['Two-wheeler', 'Smartphone']],
            ['Backend Engineer (Node.js)', 'Nimbus Tech', 'Bengaluru', '₹16L – ₹24L', '3-5 yrs', 'Full-time', true, false, 'IT', 'Own core APIs powering our marketplace at high scale.', ['Node.js', 'PostgreSQL', 'AWS']],
            ['Staff Nurse', 'Orbital Health', 'Chennai', '₹4L – ₹6L', '1-3 yrs', 'Full-time', false, false, 'Healthcare', 'Provide patient care across our multi-speciality clinics.', ['Patient care', 'BLS']],
            ['Financial Analyst', 'Litmus Finance', 'Mumbai', '₹10L – ₹14L', '2-4 yrs', 'Full-time', false, false, 'Finance', 'Build financial models and support lending decisions.', ['Excel', 'Financial modelling']],
        ];

        $jobModels = [];
        foreach ($jobs as $i => [$title, $company, $loc, $salary, $exp, $type, $remote, $featured, $cat, $desc, $skills]) {
            $c = $companyModels[$company];
            $job = Job::updateOrCreate(['title' => $title, 'company_id' => $c->id], [
                'user_id' => $c->user_id, 'company' => $c->name, 'location' => $loc, 'salary' => $salary, 'experience' => $exp,
                'type' => $type, 'remote' => $remote, 'featured' => $featured, 'category' => $cat,
                'description' => $desc.' You will collaborate closely with product, design and engineering to ship high-impact work for our growing user base across India.',
                'skills' => $skills,
                'responsibilities' => ['Own end-to-end delivery from planning to production', 'Collaborate with cross-functional teams', 'Maintain a high bar for quality'],
                'requirements' => ["{$exp} of relevant experience", 'Strong communication and collaboration skills'],
                'benefits' => ['Health insurance for you and your family', 'Flexible working hours', 'Annual learning budget'],
                'status' => 'live', 'moderation_status' => 'approved',
            ]);
            $job->created_at = now()->subDays($i + 1)->subHours(3);
            $job->save();
            $jobModels[] = $job;
        }

        $seekers = [
            ['Aditya Rao', 'seeker@jobpakdo.test', 'Frontend Developer', 'Bengaluru', 'experienced', ['React', 'TypeScript', 'Node.js', 'Tailwind CSS', 'Git']],
            ['Ananya Sharma', 'ananya@jobpakdo.test', 'Product Designer', 'Pune', 'experienced', ['Figma', 'UX Research']],
            ['Rohit Verma', 'rohit@jobpakdo.test', 'SDE Fresher', 'Kanpur', 'fresher', ['Java', 'DSA']],
            ['Priya Nair', 'priya@jobpakdo.test', 'Data Analyst', 'Delhi', 'fresher', ['SQL', 'Python']],
        ];
        $seekerModels = [];
        foreach ($seekers as [$name, $email, $headline, $city, $level, $skills]) {
            $seekerModels[] = User::updateOrCreate(['email' => $email], [
                'name' => $name, 'role' => 'seeker', 'password' => self::PASSWORD, 'phone' => '+91 98765 43210', 'is_active' => true,
                'headline' => $headline, 'city' => $city, 'experience_level' => $level, 'skills' => $skills,
                'about' => "{$headline} passionate about building great products and learning every day.",
                'experience' => $level === 'fresher' ? [] : [['role' => $headline, 'company' => 'PixelCraft', 'period' => '2022 — Present', 'desc' => 'Building client-facing dashboards and internal tools.']],
                'education' => [['school' => 'IIT Kanpur', 'degree' => 'B.Tech, Computer Science', 'period' => '2017 — 2021']],
                'languages' => ['English (Fluent)', 'Hindi (Native)'],
            ]);
        }

        // Fake resumes so applications & candidate search work in demos.
        foreach ($seekerModels as $s) {
            $path = "resumes/{$s->id}/demo.pdf";
            \Illuminate\Support\Facades\Storage::disk('local')->put($path, "%PDF-1.4\n% Demo resume for {$s->name}\n");
            $s->resume()->updateOrCreate([], ['file_name' => Str::slug($s->name, '_').'_Resume.pdf', 'file_path' => $path, 'visible' => true]);
        }

        $aditya = $seekerModels[0];
        $statuses = ['interview', 'pending', 'rejected', 'shortlisted'];
        foreach (array_slice($jobModels, 0, 4) as $i => $job) {
            Application::updateOrCreate(['job_id' => $job->id, 'user_id' => $aditya->id], [
                'status' => $statuses[$i],
                'interview_at' => $statuses[$i] === 'interview' ? now()->addDays(2)->setTime(15, 0) : null,
            ]);
        }
        foreach (array_slice($seekerModels, 1) as $i => $s) {
            Application::updateOrCreate(['job_id' => $jobModels[0]->id, 'user_id' => $s->id], ['status' => ['pending', 'shortlisted', 'pending'][$i]]);
        }
        $aditya->savedJobs()->syncWithoutDetaching([$jobModels[4]->id, $jobModels[5]->id]);

        if (! Post::exists()) {
            Post::create(['user_id' => $seekerModels[1]->id, 'text' => 'Just wrapped up a redesign sprint for a fintech client — reduced onboarding drop-off by 22%. Grateful for a team that sweats the small details 🎯', 'image_url' => 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80', 'likes_count' => 214, 'comments_count' => 0, 'shares_count' => 12]);
            Post::create(['user_id' => $companyModels['Nimbus Tech']->user_id, 'company_id' => $companyModels['Nimbus Tech']->id, 'text' => "We're hiring! 5 new openings across Frontend, Backend and DevOps in Bengaluru. Remote-friendly. Referrals welcome 🚀", 'likes_count' => 412, 'shares_count' => 44]);
            Post::create(['user_id' => $seekerModels[2]->id, 'text' => 'Cleared my first SDE interview loop today. Sharing my prep notes for anyone starting out — happy to help fellow students 🙌', 'likes_count' => 891, 'shares_count' => 67]);
        }

        if (! Blog::exists()) {
            $posts = [
                ['10 Resume Mistakes That Cost You Interviews', 'Resume Tips', 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=600&q=80'],
                ["How to Answer 'Tell Me About Yourself' Like a Pro", 'Interview Prep', 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=600&q=80'],
                ['Negotiating Your First Salary: A Practical Guide', 'Career Growth', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=600&q=80'],
                ['Remote Work in India: What Job Seekers Should Know', 'Remote Work', 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&q=80'],
            ];
            foreach ($posts as [$title, $tag, $img]) {
                Blog::create([
                    'title' => $title, 'slug' => Str::slug($title), 'tag' => $tag, 'cover_image' => $img, 'author' => 'JobPakdo Team',
                    'status' => 'published', 'published_at' => now(), 'read_time' => '5 min read',
                    'excerpt' => 'Practical, no-fluff advice to help you find, land, and grow in your next role.',
                    'content' => "Landing the right job starts with small, deliberate improvements.\n\nIn this guide we walk through the most common pitfalls we see on JobPakdo and exactly how to fix them.\n\n1. Tailor every application to the role.\n2. Quantify your impact with numbers.\n3. Keep your profile and resume up to date.\n\nGood luck — and happy job hunting!",
                ]);
            }
        }

        Announcement::firstOrCreate(['title' => 'Welcome to the new JobPakdo'], ['message' => 'Faster search, verified employers and a brand-new professional feed. Explore now!', 'status' => 'draft']);
        Ad::firstOrCreate(['title' => 'Skillbox Certification Course'], ['type' => 'Training Institute', 'placement' => 'home', 'status' => 'active', 'link_url' => 'https://example.com', 'impressions' => 18900, 'clicks' => 410]);

        $employerPlan = Plan::where('slug', 'employer')->first();
        $nimbusUser = $companyModels['Nimbus Tech']->user_id;
        if (! Subscription::where('user_id', $nimbusUser)->exists()) {
            $s = Subscription::create(['user_id' => $nimbusUser, 'plan_id' => $employerPlan->id, 'amount' => $employerPlan->price_monthly, 'billing_cycle' => 'monthly']);
            $s->activate();
        }

        Report::firstOrCreate(['reportable_type' => 'post', 'reportable_id' => Post::first()->id, 'status' => 'pending'], ['reason' => 'Routine review']);

        UserNotification::firstOrCreate(['user_id' => $aditya->id, 'text' => 'Welcome to JobPakdo! Complete your profile to get better job matches.'], ['type' => 'system', 'link' => '/seeker/settings']);

        User::whereNull('email_verified_at')->update(['email_verified_at' => now()]);

        $this->command?->info('Demo data ready. Logins (password: '.self::PASSWORD.'): admin@jobpakdo.test, seeker@jobpakdo.test, employer@jobpakdo.test');
    }
}
