<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ApplicationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $job = $this->relationLoaded('job') ? $this->job : null;
        $candidate = $this->relationLoaded('user') ? $this->user : null;

        return [
            'id' => $this->id,
            'job_id' => $this->job_id,
            'jobId' => $this->job_id,
            'role' => $job?->title ?? 'Job removed',
            'company' => $job ? ($job->companyProfile?->name ?? $job->company) : '—',
            'date' => $this->created_at?->format('M j'),
            'applied_at' => $this->created_at?->toIso8601String(),
            'status' => $this->statusLabel(),
            'status_key' => $this->status,
            'interview_at' => $this->interview_at?->toIso8601String(),
            'interview_label' => $this->interview_at?->format('M j, g:i A'),
            'cover_letter' => $this->cover_letter,
            'resume_link' => $this->resume_link,
            'name' => $candidate?->name,
            'candidate' => $candidate ? [
                'id' => $candidate->id,
                'name' => $candidate->name,
                'email' => $candidate->email,
                'phone' => $candidate->phone,
                'headline' => $candidate->headline,
                'city' => $candidate->city,
                'avatar_url' => $candidate->avatar_url,
                'has_resume' => (bool) $candidate->resume,
                'is_premium' => $candidate->relationLoaded('activeSubscription') ? (bool) $candidate->activeSubscription : $candidate->isPremium(),
            ] : null,
        ];
    }
}
