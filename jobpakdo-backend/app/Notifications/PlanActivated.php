<?php

namespace App\Notifications;

use App\Models\Subscription;

class PlanActivated extends Base
{
    public function __construct(public Subscription $subscription) {}

    public function toMail(object $user)
    {
        $s = $this->subscription;

        return $this->mail()
            ->subject("Your {$s->plan->name} plan is active")
            ->greeting('Hi '.strtok($user->name, ' ').',')
            ->line("Your **{$s->plan->name}** plan is now active until **{$s->ends_at->format('j M Y')}**.")
            ->line("Invoice: {$s->invoice_no} · Amount: ₹".number_format($s->amount).' (incl. GST)')
            ->action('View invoice', $this->url("invoice/{$s->id}"));
    }
}
