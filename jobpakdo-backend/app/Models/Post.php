<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Post extends Model
{
    use HasFactory;

    protected $fillable = ['user_id', 'company_id', 'text', 'image_url', 'likes_count', 'comments_count', 'shares_count', 'status'];

    public function user() { return $this->belongsTo(User::class); }
    public function company() { return $this->belongsTo(Company::class); }
    public function comments() { return $this->hasMany(PostComment::class); }
    public function likes() { return $this->hasMany(PostLike::class); }

    public function scopePublished($q) { return $q->where('status', 'published'); }
}
