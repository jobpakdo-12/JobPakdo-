<?php

namespace App\Notifications;

use Illuminate\Support\Collection;

/** New jobs matching a seeker's skills. Premium: sent as soon as a job goes live. Free: daily. */
class JobAlert extends Base
{
    public function __construct(public Collection $jobs, public bool $priority = false) {}

    public function toMail(object $seeker)
    {
        $count = $this->jobs->count();
        $m = $this->mail()
            ->subject($count === 1 ? "New job match: {$this->jobs->first()->title}" : "{$count} new jobs match your profile")
            ->greeting('Hi '.strtok($seeker->name, ' ').',')
            ->line($this->priority ? 'A new job matching your profile was just posted — you are among the first to know.' : 'Here are new jobs that match your skills:');

        foreach ($this->jobs->take(10) as $job) {
            $m->line("• **{$job->title}** — {$job->company}, {$job->location}".($job->salary ? " · {$job->salary}" : '').' — '.$this->url("jobs/{$job->id}"));
        }

        return $m->action('Browse all jobs', $this->url('jobs'))
            ->line('Manage job alerts in Settings → Notifications.');
    }
}
