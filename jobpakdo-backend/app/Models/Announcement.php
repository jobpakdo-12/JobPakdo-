<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Announcement extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'message',
        'status',
        'publish_at',
        'expires_at',
    ];

    protected $casts = ['publish_at' => 'datetime', 'expires_at' => 'datetime'];
}
