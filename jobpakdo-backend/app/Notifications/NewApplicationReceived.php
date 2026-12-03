<?php

namespace App\Notifications;

use App\Models\Application;

class NewApplicationReceived extends Base
{
    public function __construct(public Application $application) {}

    public function toMail(object $employer)
    {
        $a = $this->application;

        return $this->mail()
            ->subject("New applicant for {$a->job->title}")
            ->greeting('Hi '.strtok($employer->name, ' ').',')
            ->line("**{$a->user->name}** applied for **{$a->job->title}**.")
            ->when($a->user->headline, fn ($m) => $m->line('Headline: '.$a->user->headline))
            ->action('Review application', $this->url('employer/applications?job_id='.$a->job_id))
            ->line('You can switch these emails off in Settings → Notifications.');
    }
}
