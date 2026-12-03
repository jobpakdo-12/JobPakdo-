<?php

namespace App\Notifications;

class WeeklyDigest extends Base
{
    /** @param array{lines: string[], cta: string, cta_url: string} $content */
    public function __construct(public array $content) {}

    public function toMail(object $user)
    {
        $m = $this->mail()
            ->subject('Your weekly '.config('app.name').' summary')
            ->greeting('Hi '.strtok($user->name, ' ').',');
        foreach ($this->content['lines'] as $line) {
            $m->line($line);
        }

        return $m->action($this->content['cta'], $this->url($this->content['cta_url']))
            ->line('You can switch off the weekly summary in Settings → Notifications.');
    }
}
