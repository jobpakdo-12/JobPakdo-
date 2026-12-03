<?php

namespace App\Models;

use App\Support\EmailVerificationCode;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_SEEKER = 'seeker';
    public const ROLE_EMPLOYER = 'employer';
    public const ROLE_ADMIN = 'admin';
    public const ROLE_SUPER_ADMIN = 'super_admin';
    public const ADMIN_ROLES = [self::ROLE_ADMIN, self::ROLE_SUPER_ADMIN];

    protected $fillable = [
        'name', 'email', 'password', 'role', 'phone', 'is_active',
        'headline', 'city', 'experience_level', 'about', 'avatar_url',
        'skills', 'experience', 'education', 'certifications', 'projects', 'languages', 'links',
        'notification_prefs', 'last_login_at', 'last_job_alert_at',
    ];

    protected $hidden = ['password', 'remember_token'];

    // Mirror the DB defaults so freshly created models behave the same before a refresh.
    protected $attributes = ['role' => 'seeker', 'is_active' => true];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'last_login_at' => 'datetime',
        'last_job_alert_at' => 'datetime',
        'password' => 'hashed',
        'is_active' => 'boolean',
        'skills' => 'array',
        'experience' => 'array',
        'education' => 'array',
        'certifications' => 'array',
        'projects' => 'array',
        'languages' => 'array',
        'links' => 'array',
        'notification_prefs' => 'array',
    ];

    public function isAdmin(): bool { return in_array($this->role, self::ADMIN_ROLES, true); }
    public function isEmployer(): bool { return $this->role === self::ROLE_EMPLOYER; }
    public function isSeeker(): bool { return $this->role === self::ROLE_SEEKER; }

    public function mergeNotificationPreferences(array $preferences): void
    {
        DB::transaction(function () use ($preferences) {
            $user = static::whereKey($this->getKey())->lockForUpdate()->firstOrFail();
            $user->update(['notification_prefs' => array_replace($user->notification_prefs ?? [], $preferences)]);
        });
    }

    public function jobs() { return $this->hasMany(Job::class); }
    public function applications() { return $this->hasMany(Application::class); }
    public function posts() { return $this->hasMany(Post::class); }
    public function company() { return $this->hasOne(Company::class); }
    public function resume() { return $this->hasOne(Resume::class); }
    public function savedJobs() { return $this->belongsToMany(Job::class, 'saved_jobs')->withTimestamps(); }
    public function followedCompanies() { return $this->belongsToMany(Company::class, 'company_follows')->withTimestamps(); }
    public function userNotifications() { return $this->hasMany(UserNotification::class); }
    public function subscriptions() { return $this->hasMany(Subscription::class); }

    public function activeSubscription()
    {
        return $this->hasOne(Subscription::class)
            ->where('status', 'active')
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()))
            ->latestOfMany();
    }

    public function isPremium(): bool
    {
        return (bool) $this->activeSubscription;
    }

    public function notificationPref(string $key, bool $default = true): bool
    {
        return (bool) data_get($this->notification_prefs, $key, $default);
    }

    /** Percentage + hints used on the seeker dashboard, profile and resume pages. */
    public function profileCompletion(): array
    {
        $checks = [
            'name' => [(bool) $this->name, 'Add your name'],
            'phone' => [(bool) $this->phone, 'Add your mobile number'],
            'headline' => [(bool) $this->headline, 'Add a headline (e.g. "Frontend Developer")'],
            'city' => [(bool) $this->city, 'Add your city'],
            'about' => [(bool) $this->about, 'Write a short About section'],
            'skills' => [! empty($this->skills), 'Add your skills'],
            'experience' => [! empty($this->experience) || $this->experience_level === 'fresher', 'Add your work experience'],
            'education' => [! empty($this->education), 'Add your education'],
            'certifications' => [! empty($this->certifications), 'Add certifications'],
            'resume' => [(bool) $this->resume, 'Upload your resume'],
        ];
        $done = collect($checks)->filter(fn ($c) => $c[0])->count();

        return [
            'percent' => (int) round($done / count($checks) * 100),
            'missing' => collect($checks)->reject(fn ($c) => $c[0])->map(fn ($c) => $c[1])->values()->all(),
        ];
    }

    public function sendEmailVerificationNotification(): void
    {
        EmailVerificationCode::send($this);
    }

    /** E-mail preference with sensible defaults (job alerts, digest, application updates on; marketing off). */
    public function wantsEmail(string $key): bool
    {
        $defaults = ['job_alerts' => true, 'weekly_digest' => true, 'new_applications' => true, 'application_updates' => true, 'marketing' => false];

        return $this->is_active && (bool) data_get($this->notification_prefs, $key, $defaults[$key] ?? false);
    }

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ResetPassword($token));
    }
}
