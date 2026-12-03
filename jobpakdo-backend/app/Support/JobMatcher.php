<?php

namespace App\Support;

use App\Models\Job;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/** Decides which job seekers a job is relevant to (used for job-alert e-mails). */
class JobMatcher
{
    /** Keywords that describe what a seeker is looking for. */
    public static function keywords(User $seeker): Collection
    {
        return collect($seeker->skills ?? [])
            ->push($seeker->headline)
            ->filter(fn ($k) => is_string($k) && mb_strlen(trim($k)) >= 2)
            ->map(fn ($k) => mb_strtolower(trim($k)))
            ->unique()
            ->take(12)
            ->values();
    }

    public static function matches(User $seeker, Job $job): bool
    {
        $hay = mb_strtolower(implode(' ', [$job->title, implode(' ', $job->skills ?? []), $job->category]));
        $kw = self::keywords($seeker);
        if ($kw->isEmpty()) {
            return false;
        }
        $skillHit = $kw->contains(fn ($k) => str_contains($hay, $k) || str_contains($k, mb_strtolower($job->title)));
        $cityOk = ! $seeker->city || $job->remote || str_contains(mb_strtolower($job->location), mb_strtolower($seeker->city));

        return $skillHit && $cityOk;
    }

    /** Published jobs matching a seeker, newest first. */
    public static function jobsFor(User $seeker, Builder $jobs): Collection
    {
        return $jobs->get()->filter(fn (Job $j) => self::matches($seeker, $j))->values();
    }
}
