<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserNotification extends Model
{
    protected $fillable = ['user_id', 'type', 'text', 'link', 'read_at'];
    protected $casts = ['read_at' => 'datetime'];

    public function user() { return $this->belongsTo(User::class); }

    /** Create an in-app notification for a user. */
    public static function notify(int $userId, string $text, string $type = 'job', ?string $link = null): self
    {
        return static::create(['user_id' => $userId, 'text' => mb_strimwidth($text, 0, 250, '…'), 'type' => $type, 'link' => $link]);
    }
}
