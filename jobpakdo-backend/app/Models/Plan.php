<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Plan extends Model
{
    protected $fillable = ['slug', 'name', 'audience', 'price_monthly', 'price_yearly', 'features', 'job_limit', 'highlight', 'is_active', 'sort_order'];

    protected $casts = ['features' => 'array', 'highlight' => 'boolean', 'is_active' => 'boolean'];

    public function subscriptions() { return $this->hasMany(Subscription::class); }
}
