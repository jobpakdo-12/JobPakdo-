<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Report extends Model
{
    protected $fillable = ['reportable_type', 'reportable_id', 'user_id', 'reason', 'status', 'reviewed_by', 'reviewed_at'];
    protected $casts = ['reviewed_at' => 'datetime'];

    public function user() { return $this->belongsTo(User::class); }

    public function target()
    {
        return match ($this->reportable_type) {
            'job' => Job::with('user')->find($this->reportable_id),
            'post' => Post::with('user')->find($this->reportable_id),
            default => null,
        };
    }
}
