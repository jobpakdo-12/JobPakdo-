<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Company extends Model
{
    use HasFactory;

    protected $hidden = ['profile_views'];

    protected $fillable = [
        'user_id', 'name', 'website', 'industry', 'size', 'hq', 'founded', 'about',
        'logo_url', 'cover_url', 'verified', 'status', 'profile_views',
    ];

    protected $casts = ['verified' => 'boolean'];

    public function user() { return $this->belongsTo(User::class); }
    public function jobs() { return $this->hasMany(Job::class); }
    public function posts() { return $this->hasMany(Post::class); }
    public function followers() { return $this->belongsToMany(User::class, 'company_follows')->withTimestamps(); }

    public function scopeActive($q) { return $q->where('status', 'active'); }
}
