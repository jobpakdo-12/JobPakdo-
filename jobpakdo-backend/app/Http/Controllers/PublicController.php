<?php

namespace App\Http\Controllers;

use App\Models\Company;
use App\Models\Contact;
use App\Models\Job;
use App\Models\NewsletterSubscriber;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class PublicController extends Controller
{
    // GET /api/stats — homepage trust-strip counters (cached for 10 minutes)
    public function stats()
    {
        return $this->ok(Cache::remember('public_stats', 600, function () {
            $companies = Company::active()->count();

            return [
                'seekers' => User::where('role', 'seeker')->where('is_active', true)->count(),
                'employers' => $companies,
                'active_jobs' => Job::published()->count(),
                'verified_percent' => $companies ? (int) round(Company::active()->where('verified', true)->count() / $companies * 100) : 0,
                'categories' => Job::published()->whereNotNull('category')->selectRaw('category, count(*) as total')
                    ->groupBy('category')->pluck('total', 'category'),
            ];
        }));
    }

    // GET /api/settings/public — the subset of platform settings the frontend needs
    public function settings()
    {
        $all = Setting::all_();

        return $this->ok(array_merge(
            array_intersect_key($all, array_flip(Setting::PUBLIC_KEYS)),
            [
                'turnstile_site_key' => \App\Rules\Turnstile::enabled() ? config('services.turnstile.site_key') : null,
                'payments_enabled' => \App\Support\Razorpay::enabled(),
                'razorpay_key_id' => \App\Support\Razorpay::enabled() ? config('services.razorpay.key_id') : null,
                'site_name' => config('app.name'),
            ]
        ));
    }

    // POST /api/contact
    public function contact(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'topic' => 'nullable|in:general,employer,report,billing',
            'subject' => 'nullable|string|max:255',
            'message' => 'required|string|max:5000',
            'captcha' => \App\Rules\Turnstile::rules(),
        ]);
        unset($data['captcha']);
        $contact = Contact::create($data + ['status' => 'new']);

        return $this->created(['id' => $contact->id], "Message sent — we'll get back to you within 24 hours");
    }

    // POST /api/newsletter { email }
    public function newsletter(Request $request)
    {
        $data = $request->validate(['email' => 'required|email|max:190']);
        NewsletterSubscriber::firstOrCreate(['email' => strtolower($data['email'])]);

        return $this->ok(null, "You're subscribed! Watch your inbox for career tips and new jobs.");
    }
}
