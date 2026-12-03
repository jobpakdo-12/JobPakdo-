<?php

namespace App\Support;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Carbon;

/** Rules for the Premium plan perks shown on the pricing page. */
class Premium
{
    /** Premium seekers (and employers/admins) see brand-new jobs; everyone else after the early-access window. */
    public static function canSeeEarlyAccess(?User $viewer): bool
    {
        return $viewer && ($viewer->isAdmin() || $viewer->isEmployer() || $viewer->isPremium());
    }

    public static function earlyAccessHours(): int
    {
        return max(0, (int) Setting::get('premium_early_access_hours', 24));
    }

    /** Jobs created after this moment are early-access only. Null when the perk is switched off. */
    public static function earlyAccessCutoff(): ?Carbon
    {
        $h = self::earlyAccessHours();

        return $h > 0 ? now()->subHours($h) : null;
    }

    /** Advanced search filters are a Premium perk for job seekers. */
    public static function canUseAdvancedFilters(?User $viewer): bool
    {
        return self::canSeeEarlyAccess($viewer);
    }
}
