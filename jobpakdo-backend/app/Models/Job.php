<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Job extends Model
{
    use HasFactory;

    public const TYPES = ['Full-time', 'Part-time', 'Internship', 'Gig', 'Contract'];
    public const STATUSES = ['live', 'paused', 'closed', 'removed'];

    protected $hidden = ['views'];

    protected $fillable = [
        'user_id', 'company_id', 'title', 'description', 'company', 'location', 'salary', 'salary_min', 'category',
        'type', 'experience', 'remote', 'featured', 'skills', 'responsibilities', 'requirements', 'benefits',
        'status', 'moderation_status', 'views', 'expires_at',
    ];

    protected $casts = [
        'remote' => 'boolean',
        'featured' => 'boolean',
        'skills' => 'array',
        'responsibilities' => 'array',
        'requirements' => 'array',
        'benefits' => 'array',
        'expires_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::saving(function (Job $job) {
            if ($job->isDirty('salary')) {
                $job->salary_min = \App\Support\Salary::annualMin($job->salary);
            }
        });
    }

    public function user() { return $this->belongsTo(User::class); }
    public function companyProfile() { return $this->belongsTo(Company::class, 'company_id'); }
    public function applications() { return $this->hasMany(Application::class); }
    public function savedBy() { return $this->belongsToMany(User::class, 'saved_jobs')->withTimestamps(); }

    /** Published jobs a given viewer may see — hides Premium early-access jobs from free accounts and guests. */
    public function scopeVisibleTo($q, ?User $viewer)
    {
        $q->published();
        $cutoff = \App\Support\Premium::earlyAccessCutoff();
        if ($cutoff && ! \App\Support\Premium::canSeeEarlyAccess($viewer)) {
            $q->where('jobs.created_at', '<=', $cutoff);
        }

        return $q;
    }

    public function isEarlyAccess(): bool
    {
        $cutoff = \App\Support\Premium::earlyAccessCutoff();

        return $cutoff && $this->created_at && $this->created_at->gt($cutoff);
    }

    public function acceptsApplications(): bool
    {
        return $this->status === 'live'
            && $this->moderation_status === 'approved'
            && ($this->expires_at === null || $this->expires_at->isFuture());
    }

    /** Jobs visible to the public: live, approved, not expired. */
    public function scopePublished($q)
    {
        return $q->where('status', 'live')
            ->where('moderation_status', 'approved')
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()));
    }
}
