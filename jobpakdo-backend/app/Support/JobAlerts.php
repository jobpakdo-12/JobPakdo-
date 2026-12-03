<?php

namespace App\Support;

use App\Models\Application;
use App\Models\Job;
use App\Models\User;
use App\Notifications\JobAlert;
use App\Notifications\WeeklyDigest;

class JobAlerts
{
    /** Premium perk: e-mail matching Premium seekers the moment a job goes live. */
    public static function sendPriority(Job $job): void
    {
        if ($job->status !== 'live' || $job->moderation_status !== 'approved') {
            return;
        }
        Defer::run(function () use ($job) {
            User::where('role', 'seeker')->where('is_active', true)->whereNotNull('email_verified_at')
                ->whereHas('activeSubscription')
                ->chunkById(200, function ($seekers) use ($job) {
                    foreach ($seekers as $s) {
                        if ($s->wantsEmail('job_alerts') && JobMatcher::matches($s, $job)) {
                            $s->notify(new JobAlert(collect([$job]), true));
                        }
                    }
                });
        });
    }

    /** Daily digest of matching jobs for free accounts (respects the Premium early-access window). */
    public static function sendDaily(): int
    {
        $cutoff = Premium::earlyAccessCutoff() ?? now();
        $sent = 0;

        User::where('role', 'seeker')->where('is_active', true)->whereNotNull('email_verified_at')
            ->whereDoesntHave('activeSubscription')
            ->chunkById(200, function ($seekers) use ($cutoff, &$sent) {
                foreach ($seekers as $s) {
                    if (! $s->wantsEmail('job_alerts')) {
                        continue;
                    }
                    $from = $s->last_job_alert_at ?? $cutoff->copy()->subDay();
                    $jobs = JobMatcher::jobsFor($s, Job::published()->where('created_at', '>=', $from)->where('created_at', '<', $cutoff)->latest('id')->limit(200));
                    $s->forceFill(['last_job_alert_at' => $cutoff])->save();
                    if ($jobs->isNotEmpty()) {
                        $s->notify(new JobAlert($jobs));
                        $sent++;
                    }
                }
            });

        return $sent;
    }

    /** Monday summary for seekers and employers who opted in. */
    public static function sendWeekly(): int
    {
        $since = now()->subWeek();
        $sent = 0;

        User::whereIn('role', ['seeker', 'employer'])->where('is_active', true)->whereNotNull('email_verified_at')
            ->with('resume')
            ->chunkById(200, function ($users) use ($since, &$sent) {
                foreach ($users as $u) {
                    if (! $u->wantsEmail('weekly_digest')) {
                        continue;
                    }
                    $content = $u->isEmployer() ? self::employerDigest($u, $since) : self::seekerDigest($u, $since);
                    if ($content) {
                        $u->notify(new WeeklyDigest($content));
                        $sent++;
                    }
                }
            });

        return $sent;
    }

    private static function seekerDigest(User $u, $since): ?array
    {
        $newJobs = Job::published()->where('created_at', '>=', $since);
        $matches = JobMatcher::jobsFor($u, (clone $newJobs)->latest('id')->limit(300))->count();
        $total = $newJobs->count();
        $apps = Application::where('user_id', $u->id)->where('updated_at', '>=', $since)->count();
        if (! $total && ! $apps) {
            return null;
        }
        $lines = ["**{$total}** new jobs were posted this week".($matches ? ", **{$matches}** of them match your skills." : '.')];
        if ($apps) {
            $lines[] = "**{$apps}** of your applications had updates.";
        }
        $pc = $u->profileCompletion();
        if ($pc['percent'] < 100 && $pc['missing']) {
            $lines[] = "Your profile is {$pc['percent']}% complete. Next step: {$pc['missing'][0]}.";
        }

        return ['lines' => $lines, 'cta' => 'See new jobs', 'cta_url' => 'jobs?sort=recent'];
    }

    private static function employerDigest(User $u, $since): ?array
    {
        $jobIds = Job::where('user_id', $u->id)->pluck('id');
        if ($jobIds->isEmpty()) {
            return null;
        }
        $newApps = Application::whereIn('job_id', $jobIds)->where('created_at', '>=', $since)->count();
        $pending = Application::whereIn('job_id', $jobIds)->where('status', 'pending')->count();
        $live = Job::whereIn('id', $jobIds)->where('status', 'live')->count();

        return [
            'lines' => ["You received **{$newApps}** new applications this week.", "**{$pending}** applications are waiting for review.", "You have **{$live}** live job posts."],
            'cta' => 'Review applications',
            'cta_url' => 'employer/applications?status=pending',
        ];
    }
}
