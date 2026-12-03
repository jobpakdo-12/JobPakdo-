<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Application extends Model
{
    use HasFactory;

    // Stored value => label shown in the UI.
    public const STATUSES = [
        'pending' => 'Under Review',
        'shortlisted' => 'Shortlisted',
        'interview' => 'Interview',
        'offer' => 'Offer',
        'hired' => 'Hired',
        'rejected' => 'Rejected',
    ];

    protected $fillable = ['job_id', 'user_id', 'resume_link', 'cover_letter', 'status', 'interview_at', 'employer_notes'];

    protected $casts = ['interview_at' => 'datetime'];

    public function job() { return $this->belongsTo(Job::class); }
    public function user() { return $this->belongsTo(User::class); }

    public function statusLabel(): string
    {
        return self::STATUSES[$this->status] ?? ucfirst((string) $this->status);
    }
}
