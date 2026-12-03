<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JobResource extends JsonResource
{
    private const STATUS_LABELS = ['live' => 'Live', 'paused' => 'Paused', 'closed' => 'Closed', 'removed' => 'Removed'];

    public function toArray(Request $request): array
    {
        $saved = $request->attributes->get('saved_job_ids', []);
        $applied = $request->attributes->get('applied_job_ids', []);
        $company = $this->relationLoaded('companyProfile') ? $this->companyProfile : null;

        $status = $this->status;
        if ($status === 'live' && $this->moderation_status === 'pending') {
            $label = 'Pending';
        } elseif ($this->moderation_status === 'rejected') {
            $label = 'Rejected';
        } else {
            $label = self::STATUS_LABELS[$status] ?? ucfirst((string) $status);
        }

        return [
            'id' => $this->id,
            'title' => $this->title,
            'company' => $company?->name ?? $this->company,
            'company_id' => $this->company_id,
            'company_logo' => $company?->logo_url,
            'company_verified' => (bool) $company?->verified,
            'company_industry' => $company?->industry,
            'location' => $this->location,
            'salary' => $this->salary ?: 'Not disclosed',
            'experience' => $this->experience ?: 'Any',
            'type' => $this->type,
            'remote' => (bool) $this->remote,
            'featured' => (bool) $this->featured,
            'early_access' => $this->isEarlyAccess(),
            'category' => $this->category,
            'description' => $this->description,
            'skills' => $this->skills ?? [],
            'responsibilities' => $this->responsibilities ?? [],
            'requirements' => $this->requirements ?? [],
            'benefits' => $this->benefits ?? [],
            'status' => $label,
            'status_key' => $status,
            'moderation_status' => $this->moderation_status,
            'posted' => $this->created_at?->diffForHumans(),
            'posted_on' => $this->created_at?->format('M j'),
            'posted_at' => $this->created_at?->toIso8601String(),
            'expires_at' => $this->expires_at?->toIso8601String(),
            'views' => $this->when($request->user('sanctum')?->role === User::ROLE_SUPER_ADMIN, (int) $this->views),
            'applicants' => $this->when(isset($this->applications_count), fn () => (int) $this->applications_count),
            'is_saved' => in_array($this->id, $saved, true),
            'has_applied' => in_array($this->id, $applied, true),
            'recruiter' => $this->whenLoaded('user', fn () => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'headline' => $this->user->headline,
                'avatar_url' => $this->user->avatar_url,
            ]),
        ];
    }
}
