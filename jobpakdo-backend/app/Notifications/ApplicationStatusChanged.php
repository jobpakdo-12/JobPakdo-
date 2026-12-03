<?php

namespace App\Notifications;

use App\Models\Application;

class ApplicationStatusChanged extends Base
{
    public function __construct(public Application $application, public string $headline) {}

    public function toMail(object $seeker)
    {
        $a = $this->application;
        $m = $this->mail()
            ->subject($this->headline)
            ->greeting('Hi '.strtok($seeker->name, ' ').',')
            ->line($this->headline);

        if ($a->status === 'interview' && $a->interview_at) {
            $m->line('**Interview:** '.$a->interview_at->format('l, j M Y \a\t g:i A').' (IST)');
        }

        return $m->action('View my applications', $this->url('seeker/applied'));
    }
}
