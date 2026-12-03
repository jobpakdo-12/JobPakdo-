<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Resume extends Model
{
    use HasFactory;

    protected $fillable = ['user_id', 'file_name', 'file_path', 'visible'];
    protected $hidden = ['file_path'];
    protected $casts = ['visible' => 'boolean'];

    public function user() { return $this->belongsTo(User::class); }
}
