<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Subscription extends Model
{
    protected $fillable = ['invoice_no', 'user_id', 'plan_id', 'billing_cycle', 'amount', 'tax_amount', 'status', 'gateway', 'gateway_order_id', 'gateway_payment_id', 'paid_at', 'starts_at', 'ends_at', 'admin_note'];

    protected $casts = ['starts_at' => 'datetime', 'ends_at' => 'datetime', 'paid_at' => 'datetime'];

    protected static function booted(): void
    {
        static::creating(function (Subscription $s) {
            $s->invoice_no ??= 'INV-'.now()->format('ymd').'-'.strtoupper(Str::random(5));
        });
    }

    public function user() { return $this->belongsTo(User::class); }
    public function plan() { return $this->belongsTo(Plan::class); }

    public function activate(): void
    {
        $this->status = 'active';
        $this->starts_at = now();
        $this->ends_at = $this->billing_cycle === 'yearly' ? now()->addYear() : now()->addMonth();
        $this->save();
    }
}
