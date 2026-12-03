<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Setting extends Model
{
    protected $fillable = ['key', 'value'];

    public const DEFAULTS = [
        // Moderation & limits
        'auto_approve' => true,
        'require_verification' => false,
        'require_email_verification' => true,
        'maintenance_mode' => false,
        'free_employer_job_limit' => 3,
        'free_saved_jobs_limit' => 5,
        'premium_early_access_hours' => 24,

        // Monetisation
        'adsense_enabled' => true,
        'adsense_client' => 'ca-pub-9230585829849193',
        'adsense_slot' => '',
        'ga_measurement_id' => '',     // G-XXXXXXXXXX (loaded only after cookie consent)
        'gst_percent' => 18,           // plan prices are GST-inclusive
        'gstin' => '',

        // Company & legal identity (shown on Contact, Footer, Legal pages and invoices).
        // Left empty on purpose: nothing is displayed until an admin fills these in.
        'company_legal_name' => '',
        'company_address' => '',
        'support_email' => '',
        'support_phone' => '',
        'grievance_officer_name' => '',
        'grievance_officer_email' => '',
        'careers_email' => '',
        'careers_company_id' => null,  // a company on JobPakdo whose open jobs are listed on /careers
        'social_linkedin' => '',
        'social_twitter' => '',
        'social_instagram' => '',
        'social_facebook' => '',
        'social_youtube' => '',
        'legal_updated_at' => '',
    ];

    /** Keys safe to expose to everyone through GET /api/settings/public. */
    public const PUBLIC_KEYS = [
        'maintenance_mode', 'free_saved_jobs_limit', 'premium_early_access_hours', 'adsense_enabled', 'adsense_client', 'adsense_slot',
        'ga_measurement_id', 'gst_percent', 'gstin', 'company_legal_name', 'company_address', 'support_email', 'support_phone',
        'grievance_officer_name', 'grievance_officer_email', 'careers_email', 'careers_company_id',
        'social_linkedin', 'social_twitter', 'social_instagram', 'social_facebook', 'social_youtube', 'legal_updated_at',
        'require_email_verification',
    ];

    public static function all_(): array
    {
        return Cache::remember('app_settings', 300, function () {
            $stored = static::query()->pluck('value', 'key')->map(fn ($v) => json_decode($v, true))->all();
            return array_merge(self::DEFAULTS, $stored);
        });
    }

    public static function get(string $key, $default = null)
    {
        return static::all_()[$key] ?? $default ?? (self::DEFAULTS[$key] ?? null);
    }

    public static function put(array $values): void
    {
        foreach ($values as $key => $value) {
            static::updateOrCreate(['key' => $key], ['value' => json_encode($value)]);
        }
        Cache::forget('app_settings');
    }
}
