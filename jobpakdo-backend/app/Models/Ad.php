<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Ad extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'type',
        'placement',
        'impressions',
        'clicks',
        'banner_image',
        'link_url',
        'status',
    ];
}
