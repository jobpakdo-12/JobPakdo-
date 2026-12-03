<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Full profile of the signed-in user (GET /me). */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $sub = $this->activeSubscription()->with('plan')->first();
        $resume = $this->resume;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'role' => $this->role,
            'is_active' => (bool) $this->is_active,
            'email_verified' => $this->hasVerifiedEmail(),
            'headline' => $this->headline,
            'city' => $this->city,
            'experience_level' => $this->experience_level,
            'about' => $this->about,
            'avatar_url' => $this->avatar_url,
            'skills' => $this->skills ?? [],
            'experience' => $this->experience ?? [],
            'education' => $this->education ?? [],
            'certifications' => $this->certifications ?? [],
            'projects' => $this->projects ?? [],
            'languages' => $this->languages ?? [],
            'links' => $this->links ?? [],
            'notification_prefs' => array_merge([
                'job_alerts' => true, 'weekly_digest' => true, 'marketing' => false, 'new_applications' => true, 'application_updates' => true, 'feedback_contact' => false,
            ], $this->notification_prefs ?? []),
            'is_premium' => (bool) $sub,
            'plan' => $sub ? ['name' => $sub->plan->name, 'slug' => $sub->plan->slug, 'ends_at' => $sub->ends_at?->toIso8601String()] : null,
            'company' => $this->when($this->isEmployer(), fn () => $this->company ? (new CompanyResource($this->company))->resolve($request) : null),
            'resume' => $resume ? [
                'id' => $resume->id,
                'file_name' => $resume->file_name,
                'updated' => $resume->updated_at?->diffForHumans(),
                'visible' => (bool) $resume->visible,
            ] : null,
            'profile_completion' => $this->when($this->isSeeker(), fn () => $this->profileCompletion()),
            'joined' => $this->created_at?->format('M Y'),
        ];
    }
}
