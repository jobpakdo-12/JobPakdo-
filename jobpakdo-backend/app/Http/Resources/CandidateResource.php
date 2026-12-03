<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** A seeker's profile as seen by employers / admins / other members. */
class CandidateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $viewer = $request->user('sanctum');
        $canSeeContact = $viewer && ($viewer->isAdmin() || $viewer->isEmployer() || $viewer->id === $this->id);
        $resume = $this->resume;
        $canSeeResume = $resume && ($resume->visible || ($viewer && ($viewer->isAdmin() || $viewer->id === $this->id)));

        $expYears = collect($this->experience ?? [])->count();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'role' => $this->headline ?: 'Job Seeker',
            'headline' => $this->headline,
            'location' => $this->city ?: '—',
            'city' => $this->city,
            'exp' => $this->experience_level === 'fresher' ? 'Fresher' : ($expYears ? $expYears.' role'.($expYears > 1 ? 's' : '') : ucfirst((string) $this->experience_level ?: '—')),
            'experience_level' => $this->experience_level,
            'about' => $this->about,
            'avatar' => $this->avatar_url,
            'avatar_url' => $this->avatar_url,
            'skills' => $this->skills ?? [],
            'experience' => $this->experience ?? [],
            'education' => $this->education ?? [],
            'certifications' => $this->certifications ?? [],
            'projects' => $this->projects ?? [],
            'languages' => $this->languages ?? [],
            'links' => $this->links ?? [],
            'email' => $this->when($canSeeContact, $this->email),
            'phone' => $this->when($canSeeContact, $this->phone),
            'resume' => $canSeeResume ? ['file_name' => $resume->file_name, 'updated' => $resume->updated_at?->diffForHumans()] : null,
            'profile_completion' => $this->profileCompletion()['percent'],
            'is_premium' => $this->isPremium(),
        ];
    }
}
