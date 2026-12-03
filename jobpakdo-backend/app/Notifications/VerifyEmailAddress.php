<?php

namespace App\Notifications;

class VerifyEmailAddress extends Base
{
    public function __construct(public readonly string $code) {}

    public function toMail(object $user)
    {
        return $this->mail()
            ->subject('Your '.config('app.name').' verification code')
            ->greeting('Hi, '.strtok($user->name, ' ').'!')
            ->line('Your email verification code is **'.$this->code.'**.')
            ->line('Enter it while signed in to verify your email. The code expires in 10 minutes.')
            ->action('Enter verification code', $this->url('verify-email'))
            ->line('If you did not request this code, you can ignore this email.');
    }
}
