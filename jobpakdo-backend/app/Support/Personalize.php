<?php

namespace App\Support;

use App\Models\Application;
use App\Models\PostLike;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Attaches per-viewer state (saved / applied / liked / following) for API resources to read. */
class Personalize
{
    public static function jobs(Request $request, iterable $jobIds): void
    {
        $user = Viewer::user();
        $ids = collect($jobIds)->all();
        if (! $user || ! $ids) {
            return;
        }
        $request->attributes->set('saved_job_ids', DB::table('saved_jobs')->where('user_id', $user->id)->whereIn('job_id', $ids)->pluck('job_id')->map(fn ($v) => (int) $v)->all());
        $request->attributes->set('applied_job_ids', Application::where('user_id', $user->id)->whereIn('job_id', $ids)->pluck('job_id')->map(fn ($v) => (int) $v)->all());
    }

    public static function companies(Request $request, iterable $companyIds): void
    {
        $user = Viewer::user();
        $ids = collect($companyIds)->all();
        if (! $user || ! $ids) {
            return;
        }
        $request->attributes->set('followed_company_ids', DB::table('company_follows')->where('user_id', $user->id)->whereIn('company_id', $ids)->pluck('company_id')->map(fn ($v) => (int) $v)->all());
    }

    public static function posts(Request $request, iterable $postIds): void
    {
        $user = Viewer::user();
        $ids = collect($postIds)->all();
        if (! $user || ! $ids) {
            return;
        }
        $request->attributes->set('liked_post_ids', PostLike::where('user_id', $user->id)->whereIn('post_id', $ids)->pluck('post_id')->map(fn ($v) => (int) $v)->all());
    }
}
