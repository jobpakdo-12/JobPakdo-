<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class Resume extends Model
{
    use HasFactory;

    protected $fillable = ['user_id', 'file_name', 'file_path', 'visible'];
    protected $hidden = ['file_path'];
    protected $casts = ['visible' => 'boolean'];

    public function downloadFile(): ?StreamedResponse
    {
        if (str_starts_with($this->file_path, 'database/')) {
            $encoded = DB::table('resume_files')
                ->where('resume_id', $this->id)
                ->where('file_path', $this->file_path)
                ->value('content_base64');
            $contents = $encoded === null ? false : base64_decode($encoded, true);

            return $contents === false ? null : response()->streamDownload(
                static function () use ($contents): void {
                    echo $contents;
                },
                $this->file_name,
                ['Content-Type' => 'application/octet-stream'],
            );
        }

        $disk = Storage::disk('local');

        return $disk->exists($this->file_path) ? $disk->download($this->file_path, $this->file_name) : null;
    }

    public function user() { return $this->belongsTo(User::class); }
}
