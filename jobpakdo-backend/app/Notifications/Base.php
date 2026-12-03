<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

abstract class Base extends Notification
{
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    protected function url(string $path): string
    {
        return rtrim(config('app.frontend_url'), '/').'/'.ltrim($path, '/');
    }

    protected function mail(): MailMessage
    {
        return (new MailMessage)->salutation('— Team '.config('app.name'));
    }
}
