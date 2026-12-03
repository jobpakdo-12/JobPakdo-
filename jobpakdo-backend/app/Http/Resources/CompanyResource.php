<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CompanyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $following = $request->attributes->get('followed_company_ids', []);
        $viewer = $request->user('sanctum');
        $isOwnerOrAdmin = $viewer && ($viewer->isAdmin() || $viewer->id === $this->user_id);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'industry' => $this->industry ?: 'Other',
            'website' => $this->website,
            'size' => $this->size,
            'hq' => $this->hq,
            'founded' => $this->founded,
            'about' => $this->about,
            'logo_url' => $this->logo_url,
            'cover_url' => $this->cover_url,
            'verified' => (bool) $this->verified,
            'status' => $this->status,
            'openJobs' => (int) ($this->open_jobs_count ?? 0),
            'followers' => (int) ($this->followers_count ?? 0),
            'is_following' => in_array($this->id, $following, true),
            'profile_views' => $this->when($viewer?->role === User::ROLE_SUPER_ADMIN, (int) $this->profile_views),
            'user_id' => $this->when($isOwnerOrAdmin, $this->user_id),
        ];
    }
}
